<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\User;
use App\Notifications\WriterInvitation;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class WriterController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $query = User::query()
            ->where('role', 'escritor')
            ->select(['users.id', 'users.name', 'users.email', 'users.role'])
            ->addSelect([
                'articles_count' => Article::query()
                    ->selectRaw('COUNT(*)')
                    ->whereColumn('articles.user_id', 'users.id'),
            ]);

        $search = trim($data['search'] ?? '');

        if ($search !== '') {
            $query->where(function ($query) use ($search) {
                $query->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(10);

        return response()->json([
            'data' => $users->items(),
            'meta' => [
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'total' => $users->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validateWriter($request);

        $user = new User();
        $user->name = $data['name'];
        $user->email = $data['email'];
        $user->role = 'escritor';

        // El escritor establecerá su contraseña mediante la invitación.
        $user->password = Str::random(64);

        try {
            $user->save();
        } catch (QueryException $exception) {
            $this->handleDuplicateEmail($exception);
        }

        $invitation = $this->sendInvitation($user);

        return response()->json([
            'message' => $invitation['ok']
                ? 'Escritor creado. Invitación procesada correctamente.'
                : 'Escritor creado, pero la invitación no pudo procesarse. Utiliza Reenviar invitación.',
            'invitation_sent' => $invitation['ok'],
            'data' => $this->writerData($user),
        ], 201);
    }

    public function update(
        Request $request,
        User $user
    ): JsonResponse {
        abort_unless(
            $user->role === 'escritor',
            403,
            'Solo puedes editar cuentas de escritores.'
        );

        $data = $this->validateWriter($request, $user);
        $emailChanged = false;

        try {
            $updatedUser = DB::transaction(function () use (
                $user,
                $data,
                &$emailChanged
            ) {
                $currentUser = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->id);

                abort_unless(
                    $currentUser->role === 'escritor',
                    403,
                    'Solo puedes editar cuentas de escritores.'
                );

                $emailChanged = $currentUser->email !== $data['email'];

                if ($emailChanged) {
                    // Invalida enlaces asociados al correo anterior.
                    Password::broker()->deleteToken($currentUser);

                    // Revoca las sesiones basadas en tokens.
                    $currentUser->tokens()->delete();

                    $currentUser->email_verified_at = null;
                }

                $currentUser->name = $data['name'];
                $currentUser->email = $data['email'];
                $currentUser->save();

                if ($emailChanged) {
                    Password::broker()->deleteToken($currentUser);
                }

                return $currentUser;
            });
        } catch (QueryException $exception) {
            $this->handleDuplicateEmail($exception);
        }

        return response()->json([
            'message' => $emailChanged
                ? 'Escritor actualizado. Deberá iniciar sesión con el nuevo correo. Si necesita establecer su contraseña, reenvía la invitación.'
                : 'Los datos del escritor se actualizaron correctamente.',
            'email_changed' => $emailChanged,
            'data' => $this->writerData($updatedUser),
        ]);
    }

    public function destroy(User $user): JsonResponse
    {
        abort_unless(
            $user->role === 'escritor',
            403,
            'Solo puedes eliminar cuentas de escritores.'
        );

        $photoPath = null;

        try {
            DB::transaction(function () use ($user, &$photoPath) {
                $currentUser = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->id);

                abort_unless(
                    $currentUser->role === 'escritor',
                    403,
                    'Solo puedes eliminar cuentas de escritores.'
                );

                abort_if(
                    Article::query()
                        ->where('user_id', $currentUser->id)
                        ->exists(),
                    409,
                    'Este escritor tiene artículos y no puede eliminarse. Sus trabajos y autoría deben conservarse.'
                );

                $photoPath = $currentUser->photo_path;

                Password::broker()->deleteToken($currentUser);
                $currentUser->tokens()->delete();
                $currentUser->delete();
            });
        } catch (QueryException $exception) {
            if ((int) ($exception->errorInfo[1] ?? 0) === 1451) {
                abort(
                    409,
                    'La cuenta tiene registros asociados y no puede eliminarse.'
                );
            }

            throw $exception;
        }

        // Limpia la fotografía después de eliminar la cuenta.
        if ($photoPath) {
            try {
                if (!Storage::disk('public')->delete($photoPath)) {
                    report(new \RuntimeException(
                        'No se pudo eliminar la fotografía del escritor.'
                    ));
                }
            } catch (\Throwable $exception) {
                report($exception);
            }
        }

        return response()->json([
            'message' => 'La cuenta del escritor se eliminó correctamente.',
        ]);
    }

    public function invite(User $user): JsonResponse
    {
        abort_unless(
            $user->role === 'escritor',
            403,
            'Solo puedes enviar invitaciones a escritores.'
        );

        $invitation = $this->sendInvitation($user);

        return response()->json([
            'message' => $invitation['message'],
        ], $invitation['status']);
    }

    private function validateWriter(
        Request $request,
        ?User $user = null
    ): array {
        if (is_string($request->input('name'))) {
            $request->merge([
                'name' => trim($request->input('name')),
            ]);
        }

        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => strtolower(trim($request->input('email'))),
            ]);
        }

        $uniqueEmail = Rule::unique('users', 'email');

        if ($user !== null) {
            $uniqueEmail->ignore($user);
        }

        return $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => [
                'required',
                'email',
                'max:255',
                $uniqueEmail,
            ],
        ], [
            'name.required' => 'Escribe el nombre del escritor.',
            'name.max' => 'El nombre no puede superar los 120 caracteres.',
            'email.required' => 'Escribe su correo electrónico.',
            'email.email' => 'Ingresa un correo válido.',
            'email.max' => 'El correo no puede superar los 255 caracteres.',
            'email.unique' => 'Ya existe una cuenta con este correo.',
        ]);
    }

    private function writerData(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
        ];
    }

    private function handleDuplicateEmail(QueryException $exception): never
    {
        if ((int) ($exception->errorInfo[1] ?? 0) === 1062) {
            throw ValidationException::withMessages([
                'email' => ['Ya existe una cuenta con este correo.'],
            ]);
        }

        throw $exception;
    }

    private function sendInvitation(User $user): array
    {
        try {
            $status = Password::sendResetLink(
                ['email' => $user->email],
                function ($account, $token) {
                    $account->notify(new WriterInvitation($token));
                }
            );

            if ($status === Password::RESET_LINK_SENT) {
                return [
                    'ok' => true,
                    'status' => 200,
                    'message' => 'Invitación procesada correctamente.',
                ];
            }

            if ($status === Password::RESET_THROTTLED) {
                return [
                    'ok' => false,
                    'status' => 429,
                    'message' => 'Espera un minuto antes de reenviar la invitación.',
                ];
            }

            return [
                'ok' => false,
                'status' => 422,
                'message' => 'No se pudo generar la invitación.',
            ];
        } catch (\Throwable $exception) {
            report($exception);

            return [
                'ok' => false,
                'status' => 503,
                'message' => 'No se pudo procesar el correo. Revisa la configuración de envío.',
            ];
        }
    }
}