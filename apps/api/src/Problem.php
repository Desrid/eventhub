<?php

declare(strict_types=1);

namespace App;

final class Problem extends \RuntimeException
{
    public function __construct(public readonly string $problemCode, string $message, public readonly int $status = 400)
    {
        parent::__construct($message);
    }
}
