<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\PointOfInterestResource;
use App\Http\Controllers\Controller;
use App\Services\PoiService;
use App\Services\CityService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CityPoiController extends Controller
{
    public function index(string $slug, CityService $cities, PoiService $pois): AnonymousResourceCollection
    {
        $city = $cities->visibleCityBySlug($slug);

        abort_if($city === null, 404);

        return PointOfInterestResource::collection($pois->forCity($city));
    }
}
