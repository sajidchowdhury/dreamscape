<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\WorldConfigResource;
use App\Services\WorldConfigService;

class WorldConfigController extends Controller
{
    public function __invoke(WorldConfigService $config): WorldConfigResource
    {
        return new WorldConfigResource($config->sceneConfig());
    }
}
