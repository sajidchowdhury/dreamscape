<?php

use App\Http\Controllers\Api\V1\CityController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\WorldConfigController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function (): void {
    Route::get('/health', HealthController::class)->name('api.v1.health');
    Route::get('/cities', [CityController::class, 'index'])->name('api.v1.cities.index');
    Route::get('/cities/{slug}', [CityController::class, 'show'])->name('api.v1.cities.show');
    Route::get('/world/config', WorldConfigController::class)->name('api.v1.world.config');
});
