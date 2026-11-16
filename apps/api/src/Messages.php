<?php

declare(strict_types=1);

namespace App;

final class Messages
{
    public static function translate(string $code, string $fallback, string $language): string
    {
        if (!str_starts_with($language, 'en')) {
            return $fallback;
        }
        return [
            'authentication_required' => 'Sign in to your account.',
            'invalid_credentials' => 'Check your email and password. Passwords must contain 10–128 characters.',
            'invalid_name' => 'Enter a name with 2–100 characters.',
            'email_registered' => 'This email is already registered. Sign in instead.',
            'rate_limited' => 'Too many requests. Please try again in a minute.',
            'invalid_attendee' => 'Check the name and email of each attendee.',
            'invalid_attendees' => 'Include between 1 and 10 attendees.',
            'duplicate_attendee' => 'The same attendee is listed twice.',
            'already_registered' => 'One of the attendees is already booked for this event.',
            'not_enough_seats' => 'There are not enough seats for the whole group. No booking was created.',
            'registration_closed' => 'Registration is currently closed.',
            'event_unavailable' => 'This event is not available for booking.',
            'event_started' => 'Bookings cannot be canceled after the event starts.',
            'idempotency_key_reused' => 'This request key belongs to a different booking.',
            'not_found' => 'The requested resource was not found.',
            'forbidden' => 'You do not have permission to access this resource.',
            'invalid_json' => 'The request contains invalid JSON.',
            'service_unavailable' => 'The service is temporarily unavailable. Please try again.',
        ][$code] ?? $fallback;
    }
}
