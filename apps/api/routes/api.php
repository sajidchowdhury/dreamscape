<?php

use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\CityPoiController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\PropertyController;
use App\Http\Controllers\Api\V1\WorldConfigController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class)->name('api.v1.health');
    Route::get('/cities', [CityController::class, 'index'])->name('api.v1.cities.index');
    Route::get('/cities/{slug}', [CityController::class, 'show'])->name('api.v1.cities.show');
    Route::get('/cities/{slug}/pois', [CityPoiController::class, 'index'])->name('api.v1.cities.pois');
    Route::get('/cities/{slug}/properties', [PropertyController::class, 'index'])->name('api.v1.cities.properties');
    Route::get('/properties/{property}', [PropertyController::class, 'show'])
        ->whereNumber('property')
        ->name('api.v1.properties.show');
    Route::get('/world/config', WorldConfigController::class)->name('api.v1.world.config');
});
