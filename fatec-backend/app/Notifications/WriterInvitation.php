<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WriterInvitation extends Notification
{
    public function __construct(
        private string $token
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $url = rtrim(config('fatec.frontend_url'), '/')
            . '/establecer-contrasena?'
            . http_build_query([
                'token' => $this->token,
                'email' => $notifiable->email,
            ]);

        $broker = config('auth.defaults.passwords');

        $minutes = config(
            "auth.passwords.{$broker}.expire",
            60
        );

        return (new MailMessage)
            ->subject('Invitación como escritor de FATEC')
            ->greeting("Hola, {$notifiable->name}")
            ->line(
                'El administrador de FATEC ha habilitado tu cuenta de escritor.'
            )
            ->line(
                'Utiliza este enlace para establecer tu contraseña.'
            )
            ->action('Establecer contraseña', $url)
            ->line(
                "El enlace vence en {$minutes} minutos."
            )
            ->line(
                'Si no esperabas esta invitación, contacta a la organización.'
            )
            ->salutation('FATEC — Faro Teológico en Contexto');
    }
}