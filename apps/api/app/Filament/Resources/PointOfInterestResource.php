<?php

namespace App\Filament\Resources;

use App\Filament\Resources\PointOfInterestResource\Pages;
use App\Models\PointOfInterest;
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

class PointOfInterestResource extends Resource
{
    protected static ?string $model = PointOfInterest::class;

    protected static string|UnitEnum|null $navigationGroup = 'City content';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-map-pin';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('city_id')
                ->relationship(name: 'city', titleAttribute: 'name')
                ->required(),
            TextInput::make('name')->required()->maxLength(255),
            Select::make('kind')->options([
                    'school' => 'School',
                    'college' => 'College',
                    'university' => 'University',
                    'hospital' => 'Hospital',
                    'clinic' => 'Clinic',
                    'pharmacy' => 'Pharmacy',
                    'place_of_worship' => 'Place of worship',
                    'market' => 'Market',
                    'bank' => 'Bank',
                    'police' => 'Police',
                    'fire_station' => 'Fire station',
                    'library' => 'Library',
                    'civic' => 'Civic',
                    'transport' => 'Transport',
                    'park' => 'Park',
                    'stadium' => 'Stadium',
                ]),
            TextInput::make('latitude')->numeric()->minValue(-90)->maxValue(90),
            TextInput::make('longitude')->numeric()->minValue(-180)->maxValue(180),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->searchable()->sortable(),
                TextColumn::make('kind')->badge()->sortable(),
                TextColumn::make('latitude')->numeric(decimalPlaces: 6),
                TextColumn::make('longitude')->numeric(decimalPlaces: 6),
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
            'index' => Pages\ListPointOfInterests::route('/'),
            'create' => Pages\CreatePointOfInterest::route('/create'),
            'edit' => Pages\EditPointOfInterest::route('/{record}/edit'),
        ];
    }
}
