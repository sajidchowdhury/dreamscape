<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Services\CityService;
use App\Services\PropertyService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PropertyController extends Controller
{
    public function index(string $slug, CityService $cities, PropertyService $properties): AnonymousResourceCollection
    {
        $city = $cities->visibleCityBySlug($slug);

        abort_if($city === null, 404);

        return PropertyResource::collection($properties->forCity($city));
    }

    public function show(int $id, PropertyService $properties): PropertyResource
    {
        $property = $properties->find($id);

        abort_if($property === null, 404);

        return new PropertyResource($property);
    }
}
