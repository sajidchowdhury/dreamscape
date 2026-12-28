<?php

namespace App\Providers\Filament;

use App\Filament\Resources\BuildingResource;
use App\Filament\Resources\FloorResource;
use App\Filament\Resources\PointOfInterestResource;
use App\Filament\Resources\PropertyResource;
use App\Filament\Resources\UnitResource;
use Filament\Http\Middleware\Authenticate;
use Filament\Pages\Dashboard;
use Filament\Panel;
use Filament\PanelProvider;
use Illuminate\Cookie\Middleware\AddQueuedCookiesToResponse;
use Illuminate\Cookie\Middleware\EncryptCookies;
use Illuminate\Foundation\Http\Middleware\VerifyCsrfToken;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\View\Middleware\ShareErrorsFromSession;

class AdminPanelProvider extends PanelProvider
{
    public function panel(Panel $panel): Panel
    {
        return $panel
            ->default()
            ->id('admin')
            ->path('admin')
            ->login()
            // Filament 4 does not auto-register the Dashboard: without an
            // explicit page the panel root redirects to itself (empty
            // navigation), so the dashboard must own the root URI.
            ->pages([
                Dashboard::class,
            ])
            // Filament 4 likewise does not auto-discover resources in this
            // setup (the panel provider only lists what it is told to), so
            // the Phase 2 content resources are registered explicitly.
            ->resources([
                PointOfInterestResource::class,
                PropertyResource::class,
                BuildingResource::class,
                FloorResource::class,
                UnitResource::class,
            ])
            ->middleware([
                EncryptCookies::class,
                AddQueuedCookiesToResponse::class,
                StartSession::class,
                ShareErrorsFromSession::class,
                VerifyCsrfToken::class,
            ])
            ->authMiddleware([
                Authenticate::class,
            ]);
    }
}
