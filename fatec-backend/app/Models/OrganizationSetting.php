<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class OrganizationSetting extends Model
{
    public const MAIN_ID = 1;

    protected $fillable = [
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

    protected $appends = [
        'whatsapp_url',
    ];

    public function getWhatsappUrlAttribute(): ?string
    {
        if (!$this->whatsapp) {
            return null;
        }

        return 'https://wa.me/' . $this->whatsapp;
    }
}