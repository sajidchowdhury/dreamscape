'use client';

/**
 * FeniMap (Phase 2, BUILD-PLAN §14 "MapLibre GL JS city maps"): 2D OSM view
 * of Feni with the same real POIs from the API as 3D pins. Raster tiles come
 * from tile.openstreetmap.org with required attribution (ADR-004 documents
 * the tile policy; a vector style + self-hosted tiles is the production step).
 */

import { useEffect, useRef } from 'react';
import { Map as MapLibreMap, Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Poi } from '@dreamscape/shared-types';

const FENI_CENTER: [number, number] = [91.3965, 23.0068]; // OSM city node 1599654460

const KIND_DOTS: Record<string, string> = {
  school: '#7dd3fc',
  college: '#7dd3fc',
  university: '#7dd3fc',
  hospital: '#fda4af',
  clinic: '#fda4af',
  pharmacy: '#fda4af',
  place_of_worship: '#c4b5fd',
  market: '#fbbf24',
  bank: '#fbbf24',
  police: '#60a5fa',
  fire_station: '#60a5fa',
  library: '#60a5fa',
  civic: '#60a5fa',
  transport: '#34d399',
  park: '#4ade80',
  stadium: '#4ade80',
};

export default function FeniMap({
  pois,
  selectedPoi,
  onSelectPoi,
}: {
  pois: Poi[];
  selectedPoi: Poi | null;
  onSelectPoi: (poi: Poi | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const selectionMarkerRef = useRef<Marker | null>(null);

  // Map bootstrap (once)
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new MapLibreMap({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          'osm-raster': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution:
              '<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer noopener">© OpenStreetMap contributors</a>',
            maxzoom: 19,
          },
        },
        layers: [{ id: 'osm', type: 'raster', source: 'osm-raster' }],
      },
      center: FENI_CENTER,
      zoom: 13.6,
    });
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = [];
      selectionMarkerRef.current = null;
    };
  }, []);

  // POI markers (DOM = accessible labels)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = pois.map((poi) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.title = poi.name;
      dot.setAttribute('aria-label', poi.name);
      dot.className =
        'pointer-events-auto h-4 w-4 rounded-full border-2 border-white/90 shadow-md transition-transform hover:scale-125';
      dot.style.backgroundColor = KIND_DOTS[poi.kind] ?? '#e2e8f0';
      dot.addEventListener('click', () => onSelectPoi(poi));

      const marker = new Marker({ element: dot })
        .setLngLat([poi.coordinates.longitude, poi.coordinates.latitude])
        .addTo(map);
      return marker;
    });
  }, [pois, onSelectPoi]);

  // Selection: recenters + highlights
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    selectionMarkerRef.current?.remove();
    selectionMarkerRef.current = null;

    if (!selectedPoi) return;

    const ring = document.createElement('div');
    ring.className = 'h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sky-300/90 bg-sky-300/20 shadow-lg';
    selectionMarkerRef.current = new Marker({ element: ring })
      .setLngLat([selectedPoi.coordinates.longitude, selectedPoi.coordinates.latitude])
      .addTo(map);

    map.easeTo({
      center: [selectedPoi.coordinates.longitude, selectedPoi.coordinates.latitude],
      zoom: 15.5,
      duration: 900,
    });
  }, [selectedPoi]);

  return (
    <div className="absolute inset-0" aria-label="Feni map (OpenStreetMap raster tiles)">
      <div ref={containerRef} className="h-full w-full" />
    </div>
  );
}
