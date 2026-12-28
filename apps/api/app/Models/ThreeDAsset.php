<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ThreeDAsset extends Model
{
    protected $fillable = [
        'name',
        'kind',
        'url',
        'size_bytes',
        'checksum',
        'quality_tier',
        'is_active',
    ];

    protected $casts = [
        'size_bytes' => 'integer',
        'is_active' => 'boolean',
    ];
}
