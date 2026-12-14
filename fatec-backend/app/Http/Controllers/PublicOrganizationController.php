<?php

namespace App\Http\Controllers;

use App\Models\OrganizationSetting;
use Illuminate\Http\JsonResponse;

class PublicOrganizationController extends Controller
{
    public function show(): JsonResponse
    {
        $settings = OrganizationSetting::query()
            ->findOrFail(OrganizationSetting::MAIN_ID);

        return response()->json([
            'data' => [
                'name' => $settings->name,

                'about' => $settings->about,
                'mission' => $settings->mission,
                'vision' => $settings->vision,

                'email' => $settings->email,
                'phone' => $settings->phone,
                'whatsapp' => $settings->whatsapp,
                'whatsapp_url' => $settings->whatsapp_url,

                'address' => $settings->address,
                'office_hours' => $settings->office_hours,
            ],
        ]);
    }
}