<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CityResource;
use App\Services\CityService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CityController extends Controller
{
    public function index(CityService $cities): AnonymousResourceCollection
    {
        return CityResource::collection($cities->visibleCities());
    }

    public function show(string $slug, CityService $cities): CityResource
    {
        $city = $cities->visibleCityBySlug($slug);

        abort_if($city === null, 404);

        return new CityResource($city);
    }
}
