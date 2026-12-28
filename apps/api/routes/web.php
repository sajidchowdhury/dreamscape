<?php

use Illuminate\Support\Facades\Route;

Route::get('/', fn () => response()->json([
    'name' => 'Dreamscape API',
    'status' => 'ok',
    'version' => 'v1',
]));
