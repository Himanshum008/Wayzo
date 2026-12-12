'use client'
import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet'
import * as L from 'leaflet'


 type Props = {
    driverLocation:[number, number] | null,
    pickUpLocation:[number, number] | null,
    dropLocation:[number, number] | null,
    mapStatus: string,
    pickupRouteStyle?: "solid" | "dashed",
    onStats: (data: {
      distanceToPickUp:number,
      etaToPickUp:number,
      distanceToDrop:number,
      etaToDrop:number
    })=>void,
}

function FitBounds({
  pLat,
  pLon,
  dLat,
  dLon,
}: {
  pLat: number
  pLon: number
  dLat: number
  dLon: number
}) {
  const map = useMap()
  useEffect(() => {
    map.invalidateSize()
    map.fitBounds(
      [
        [pLat, pLon],
        [dLat, dLon],
      ],
      { padding: [72, 72], maxZoom: 17, animate: true, duration: 0.8 }
    )
  }, [map, pLat, pLon, dLat, dLon])
  return null
}

const pickUpIcon = new L.DivIcon({
  html:` <div style="display: flex; flex-direction:column; align-items:center; 
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.28))">

<div style="
background:#0a0a0a;color:#fff;
padding: 5px 13px; border-radius: 100px;
font-size:10px;font-weight:800; letter-spacing:0.1em;
text-transform:uppercase; white-space:nowrap;
font-family:-system-ui;">PICKUP</div>
<div style="width: 2px;height:9px; background: #0a0a0a"></div>
<div style="
width: 10px; height: 10px; background: #0a0a0a; border-radius: 50%;
border: 2.5px solid #fff;
box-shadow:0 2px 6px rgba(0,0,0,0.3);
"></div></div>`,
className:"",
iconSize:[80,50],
iconAnchor:[40,50]
})

const dropIcon = new L.DivIcon({
  html:` <div style="display: flex; flex-direction:column; align-items:center; 
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.28))">

<div style="
background:#0a0a0a;color:#fff;
padding: 5px 13px; border-radius: 100px;
font-size:10px;font-weight:800; letter-spacing:0.1em;
text-transform:uppercase; white-space:nowrap;
font-family:-system-ui;">DROP</div>
<div style="width: 2px;height:9px; background: #0a0a0a"></div>
<div style="
width: 10px; height: 10px; background: #0a0a0a; border-radius: 50%;
border: 2.5px solid #fff;
box-shadow:0 2px 6px rgba(0,0,0,0.3);
"></div></div>`,
className:"",
iconSize:[70,50],
iconAnchor:[35,50]
})

const driverIcon = new L.DivIcon({
  html: `<div id="car-marker" style="
width:52px; height: 52px;
display: flex; align-items:center; justify-content:center;
transform-origin:center;
transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1);
filter: drop-shadow(0 6px 18px rgba(0,0,0,0.5));">

<div style="
background:#0a0a0a;
width: 46px; height: 46px;
border-radius: 50%;
display: flex; align-items:center; justify-content:center;
box-shadow: 0 0 0 3px #fff, 0 0 0 5px #0a0a0a, 0 8px 28px rgba(0,0,0,0.5);
">
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5 11L6.5 6.5H17.5L19 11" stroke="white" stroke-width="1.6"
stroke-linecap="round"/>
<rect x="3" y="11" width="18" height="7" rx="2" stroke="white" stroke-width="1.6"/>
<circle cx="7.5" cy="18.5" r="1.5" fill="white"/>
<circle cx="16.5" cy="18.5" r="1.5" fill="white"/>
<path d="M3 14H21" stroke="white" stroke-width="1" opacity="0.35"/>
</svg>
</div>
</div>`,
className: "",
iconSize: [52, 52],
iconAnchor: [26, 26],
})

function LiveRideMap({ driverLocation, pickUpLocation, dropLocation, mapStatus, pickupRouteStyle = "dashed", onStats }: Props) {
  const [routeToPickUp, setRouteToPickUp] = useState<[number, number] []>([])
  const [routeToDrop, setRouteToDrop] = useState<[number, number] []>([])

  const pLat = pickUpLocation?.[0]
  const pLon = pickUpLocation?.[1]
  const dLat = dropLocation?.[0]
  const dLon = dropLocation?.[1]
  const drLat = driverLocation?.[0]
  const drLon = driverLocation?.[1]

  useEffect(()=>{
    if(pLat === undefined || pLon === undefined || dLat === undefined || dLon === undefined) return;

    let cancelled = false

    type OsrmRoute = {
      distance: number
      duration: number
      geometry: {
        coordinates: [number, number][]
      }
    }

    const getRoute = async (startLat:number, startLon:number, endLat:number, endLon:number): Promise<OsrmRoute | undefined> => {
      const response = await axios.get(`https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${endLon},${endLat}?overview=full&geometries=geojson`)
      return response.data.routes?.[0]
    }

    const toLatLngs = (route: OsrmRoute): [number, number][] =>
      route.geometry.coordinates.map(([lon,lat])=>[lat,lon])

    const fetchRoute = async ()=> {
      try {
        if(drLat !== undefined && drLon !== undefined) {
          if(mapStatus==="arriving") {
            const [pickUpRoute, dropRoute] = await Promise.all([
              getRoute(drLat, drLon, pLat, pLon),
              getRoute(pLat, pLon, dLat, dLon),
            ])
            if(cancelled) return
            setRouteToPickUp(pickUpRoute ? toLatLngs(pickUpRoute) : [])
            setRouteToDrop(dropRoute ? toLatLngs(dropRoute) : [])
          } else {
            const dropRoute = await getRoute(drLat, drLon, dLat, dLon)
            if(cancelled) return
            setRouteToPickUp([])
            setRouteToDrop(dropRoute ? toLatLngs(dropRoute) : [])
          }
          const dropRoute = await getRoute(dLat, dLon, drLat, drLon)
          const pickUpRoute = await getRoute(drLat, drLon, pLat, pLon)
          onStats?.({
            distanceToPickUp:(pickUpRoute?.distance ?? 0)/1000,
            etaToPickUp:(pickUpRoute?.duration ?? 0)/60,
            distanceToDrop:(dropRoute?.distance ?? 0)/1000,
            etaToDrop:(dropRoute?.duration ?? 0)/60
          })
        } else {
          const directRoute = await getRoute(pLat, pLon, dLat, dLon)
          if(cancelled) return
          const coords = directRoute ? toLatLngs(directRoute) : []
          if(mapStatus==="arriving") {
            setRouteToPickUp(coords)
            setRouteToDrop([])
          } else {
            setRouteToPickUp([])
            setRouteToDrop(coords)
          }
          onStats?.({
            distanceToPickUp:0,
            etaToPickUp:0,
            distanceToDrop:0,
            etaToDrop:0
          })
        }
      } catch (error) {
        console.log(error)
      }
    }

    fetchRoute()
    return () => {
      cancelled = true
    }
  },[pLat, pLon, dLat, dLon, drLat, drLon, mapStatus])

  const showPickUpMarker = mapStatus === "arriving"
  const showPickUpRoute = mapStatus === "arriving" && routeToPickUp.length > 0
  const showDropRoute = (mapStatus === "arriving" || mapStatus === "ongoing") && routeToDrop.length > 0

  return (
    <div className='relative h-full w-full bg-zinc-100'>
            {pickUpLocation && dropLocation && <MapContainer
            style={{width:"100%", height:"100%"}} center={pickUpLocation} zoom={13} zoomControl={false}>
                <TileLayer
                attribution='&copy; <a href="https://carto.com">"CARTO"</a> contributors'
                url="https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5ky5_1_fd88460180786e7e0f39565d"
                />
                  <FitBounds pLat={pLat!} pLon={pLon!} dLat={dLat!} dLon={dLon!} />
                  {showPickUpMarker && <Marker
                  position={pickUpLocation}
                  icon={pickUpIcon}
                  />}

                  {dropLocation && <Marker
                  position={dropLocation}
                  icon={dropIcon}
                  />}

                  {driverLocation && <Marker
                  position={driverLocation}
                  icon={driverIcon}
                  />}

                  {showPickUpRoute && (
                    <Polyline
                      positions={routeToPickUp}
                      pathOptions={{
                        color: pickupRouteStyle === "solid" ? "#0a0a0a" : "#2563eb",
                        weight: 4,
                        ...(pickupRouteStyle === "dashed" ? { dashArray: "6, 8" } : {}),
                        lineCap: "round",
                        lineJoin: "round",
                      }}
                    />
                  )}

                  {showDropRoute && (
                    <Polyline positions={routeToDrop} pathOptions={{color:"#0a0a0a", weight:4, lineCap:"round", lineJoin:"round"}} />
                  )}
            </MapContainer>}
        </div>
  )
}

export default LiveRideMap