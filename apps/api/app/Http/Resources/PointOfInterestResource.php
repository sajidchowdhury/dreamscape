<?php

namespace App\Http\Resources;

use App\Models\PointOfInterest;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin PointOfInterest
 */
class PointOfInterestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'kind' => $this->kind,
            'coordinates' => [
                'latitude' => (float) $this->latitude,
                'longitude' => (float) $this->longitude,
            ],
            'display_names' => [
                'en' => $this->meta['name_en'] ?? null,
                'bn' => $this->meta['name_bn'] ?? null,
            ],
            'osm' => [
                'type' => $this->meta['osm_type'] ?? null,
                'id' => $this->meta['osm_id'] ?? null,
            ],
        ];
    }
}
