<?php

namespace App\Filament\Resources;

use App\Filament\Resources\UnitResource\Pages;
use App\Models\Unit;
use BackedEnum;
use UnitEnum;
use Filament\Actions\BulkActionGroup;
use Filament\Actions\DeleteBulkAction;
use Filament\Actions\EditAction;
use Filament\Actions\ViewAction;
use Filament\Forms\Components\Select;
use Filament\Forms\Components\Textarea;
use Filament\Forms\Components\TextInput;
use Filament\Resources\Resource;
use Filament\Schemas\Schema;
use Filament\Tables\Columns\TextColumn;
use Filament\Tables\Table;

class UnitResource extends Resource
{
    protected static ?string $model = Unit::class;

    protected static string|UnitEnum|null $navigationGroup = 'Real estate';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-home-modern';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('floor_id')
                ->relationship(name: 'floor', titleAttribute: 'name', modifyQueryUsing: fn ($query) => $query->with('building'))
                ->getOptionLabelFromRecordUsing(fn ($record) => $record->building->name.' - floor '.$record->number)
                ->searchable()
                ->required(),
            TextInput::make('label')->required()->maxLength(255),
            TextInput::make('area_sq_m')->numeric()->minValue(0),
            TextInput::make('bedrooms')->numeric()->minValue(0)->maxValue(20),
            Select::make('status')->options([
                    'draft' => 'Draft',
                    'prototype' => 'Prototype',
                    'available' => 'Available',
                    'reserved' => 'Reserved',
                    'sold' => 'Sold',
                ])->default('draft')->required(),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('label')->searchable()->sortable(),
                TextColumn::make('floor.building.name')->label('Building'),
                TextColumn::make('floor.number')->label('Floor')->sortable(),
                TextColumn::make('area_sq_m')->numeric(decimalPlaces: 2)->suffix(' sq m'),
                TextColumn::make('bedrooms')->placeholder('-'),
                TextColumn::make('status')->badge(),
            ])
            ->filters([
                //
            ])
            ->actions([
                ViewAction::make(),
                EditAction::make(),
            ])
            ->bulkActions([
                BulkActionGroup::make([
                    DeleteBulkAction::make(),
                ]),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListUnits::route('/'),
            'create' => Pages\CreateUnit::route('/create'),
            'edit' => Pages\EditUnit::route('/{record}/edit'),
        ];
    }
}
