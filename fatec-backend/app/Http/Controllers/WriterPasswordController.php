<?php

namespace App\Http\Controllers;

use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;

class WriterPasswordController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        if (is_string($request->input('email'))) {
            $request->merge([
                'email' => strtolower(
                    trim($request->input('email'))
                ),
            ]);
        }

        $data = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => [
                'required',
                'confirmed',
                PasswordRule::min(10)
                    ->mixedCase()
                    ->numbers(),
            ],
        ]);

        $status = Password::reset(
            [
                ...$data,
                'role' => 'escritor',
            ],
            function ($user, $password) {
                $user->password = $password;
                $user->remember_token = Str::random(60);
                $user->save();

                $user->tokens()->delete();

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            return response()->json([
                'message' => 'El enlace no es válido o ha vencido. Solicita al administrador una nueva invitación.',
            ], 422);
        }

        return response()->json([
            'message' => 'Contraseña establecida. Ya puedes iniciar sesión.',
        ]);
    }
}