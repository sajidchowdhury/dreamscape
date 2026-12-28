<?php

namespace App\Filament\Resources;

use App\Filament\Resources\BuildingResource\Pages;
use App\Models\Building;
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

class BuildingResource extends Resource
{
    protected static ?string $model = Building::class;

    protected static string|UnitEnum|null $navigationGroup = 'Real estate';

    protected static string|BackedEnum|null $navigationIcon = 'heroicon-o-building-office';

    public static function form(Schema $schema): Schema
    {
        return $schema->components([
            Select::make('property_id')
                ->relationship(name: 'property', titleAttribute: 'title')
                ->searchable()
                ->required(),
            TextInput::make('name')->required()->maxLength(255),
            TextInput::make('latitude')->numeric()->minValue(-90)->maxValue(90)
                ->helperText('Leave empty for prototype buildings without real coordinates.'),
            TextInput::make('longitude')->numeric()->minValue(-180)->maxValue(180),
        ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                TextColumn::make('name')->searchable()->sortable(),
                TextColumn::make('property.title')->label('Property'),
                TextColumn::make('floors_count')->counts('floors')->label('Floors'),
                TextColumn::make('latitude')->numeric(decimalPlaces: 6)->placeholder('-'),
                TextColumn::make('longitude')->numeric(decimalPlaces: 6)->placeholder('-'),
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
            'index' => Pages\ListBuildings::route('/'),
            'create' => Pages\CreateBuilding::route('/create'),
            'edit' => Pages\EditBuilding::route('/{record}/edit'),
        ];
    }
}
