<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\OrganizationSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrganizationSettingController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = OrganizationSetting::query()
            ->findOrFail(OrganizationSetting::MAIN_ID);

        return response()->json([
            'data' => $settings,
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $fields = [
            'name',
            'about',
            'mission',
            'vision',
            'email',
            'phone',
            'whatsapp',
            'address',
            'office_hours',
        ];

        foreach ($fields as $field) {
            if (is_string($request->input($field))) {
                $value = trim($request->input($field));

                $request->merge([
                    $field => $value === '' ? null : $value,
                ]);
            }
        }

        // Permite pegar un número con espacios, guiones,
        // paréntesis o el signo + al inicio.
        if (is_string($request->input('whatsapp'))) {
            $whatsapp = preg_replace(
                '/[\s()\-]+/',
                '',
                $request->input('whatsapp')
            );

            if (str_starts_with($whatsapp, '+')) {
                $whatsapp = substr($whatsapp, 1);
            }

            $request->merge([
                'whatsapp' => $whatsapp,
            ]);
        }

        $data = $request->validate([
            'name' => [
                'required',
                'string',
                'max:180',
            ],
            'about' => [
                'nullable',
                'string',
                'max:10000',
            ],
            'mission' => [
                'nullable',
                'string',
                'max:3000',
            ],
            'vision' => [
                'nullable',
                'string',
                'max:3000',
            ],
            'email' => [
                'nullable',
                'email',
                'max:254',
            ],
            'phone' => [
                'nullable',
                'string',
                'max:40',
            ],
            'whatsapp' => [
                'nullable',
                'string',
                'regex:/^[1-9][0-9]{7,14}$/',
            ],
            'address' => [
                'nullable',
                'string',
                'max:500',
            ],
            'office_hours' => [
                'nullable',
                'string',
                'max:255',
            ],
        ], [
            'name.required' =>
                'Escribe el nombre de la organización.',

            'string' =>
                'El campo :attribute debe contener texto.',

            'max' =>
                'El campo :attribute no puede superar los :max caracteres.',

            'email.email' =>
                'Escribe un correo electrónico válido.',

            'whatsapp.regex' =>
                'Escribe el número de WhatsApp con código de país. '
                . 'Para Ecuador utiliza 593 seguido del número, '
                . 'sin el cero inicial.',
        ], [
            'name' => 'nombre de la organización',
            'about' => 'presentación',
            'mission' => 'misión',
            'vision' => 'visión',
            'email' => 'correo electrónico',
            'phone' => 'teléfono',
            'whatsapp' => 'WhatsApp',
            'address' => 'dirección',
            'office_hours' => 'horario de atención',
        ]);

        // El formulario enviará todos los campos.
        // Los opcionales omitidos se limpian.
        $data = array_merge([
            'about' => null,
            'mission' => null,
            'vision' => null,
            'email' => null,
            'phone' => null,
            'whatsapp' => null,
            'address' => null,
            'office_hours' => null,
        ], $data);

        $settings = DB::transaction(function () use ($data) {
            $currentSettings = OrganizationSetting::query()
                ->lockForUpdate()
                ->findOrFail(OrganizationSetting::MAIN_ID);

            $currentSettings->update($data);

            return $currentSettings;
        });

        return response()->json([
            'message' =>
                'La información institucional se actualizó correctamente.',
            'data' => $settings,
        ]);
    }
}