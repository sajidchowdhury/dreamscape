<?php

namespace App\Services;

use App\Models\WorldConfig;

class WorldConfigService
{
    public function sceneConfig(): WorldConfig
    {
        return WorldConfig::query()->firstOrNew(['key' => 'scene']);
    }
}
