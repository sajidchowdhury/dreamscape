<?php

namespace App\Http\Resources;

use App\Models\WorldConfig;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin WorldConfig
 */
class WorldConfigResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $payload = $this->payload ?? [];

        return [
            'version' => (int) ($payload['version'] ?? 1),
            'scene' => [
                'camera' => $payload['camera'] ?? [],
                'messages' => $payload['messages'] ?? [],
                'animation' => $payload['animation'] ?? [],
            ],
            'attribution' => $payload['attribution'] ?? [],
        ];
    }
}
