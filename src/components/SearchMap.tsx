import axios from 'axios'
import * as L from 'leaflet'
import { MapPin, Navigation, Navigation2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import React, { useEffect, useState } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet'

type props={
    pickUp:string,
    drop:string,
    onChange:(p:string,d:string)=>void,
    onDistance:(d:number)=>void
}

function FitBound({p1, p2}:{p1:[number,number], p2:[number,number]}){
  const map = useMap()
  useEffect(()=> {
    map.invalidateSize()
    map.fitBounds([p1,p2],{padding:[72,72], maxZoom:18, animate:true, duration:1})  
  },[p1,p2,map])
  return null
}

const pickUpIcon = new L.DivIcon({
  html:` <div style="display: flex; flex-direction:column; align-items:center; 
  filter: drop-shadow(0 6px 18px rgba(0,0,0,0.22))">

<div style="
background:#0a0a0a;color:#fff;
padding: 5px 14px; border-radius: 100px;
font-size:10px;font-weight:800; letter-spacing:0.14em;
text-transform:uppercase; white-space:nowrap;
font-family:-apple-system, system-ui, sans-serif;
box-shadow:0 2px 12px rgba(0,0,0,0.25);
">PICKUP</div>
<div style="width: 2px;height:10px; background: #0a0a0a; opacity:0.4"></div>
<div style="
width: 13px; height: 13px; background: #00a0a; border-radius: 50%;
border: 3px solid #fff;
box-shadow:000 2px rgba(0,0,0,0.15), 0 3px 10px rgba(0,0,0,0.3);
"></div>`,
className:"",
iconSize:[90,58],
iconAnchor:[45,58]
})

const dropIcon = new L.DivIcon({
  html:` <div style="display: flex; flex-direction:column; align-items:center; 
  filter: drop-shadow(0 6px 18px rgba(0,0,0,0.22))">

<div style="
background:#0a0a0a;color:#fff;
padding: 5px 14px; border-radius: 100px;
font-size:10px;font-weight:800; letter-spacing:0.14em;
text-transform:uppercase; white-space:nowrap;
font-family:-apple-system, system-ui, sans-serif;
box-shadow:0 2px 12px rgba(0,0,0,0.25);
">DROP</div>
<div style="width: 2px;height:10px; background: #0a0a0a; opacity:0.4"></div>
<div style="
width: 13px; height: 13px; background: #00a0a; border-radius: 50%;
border: 3px solid #fff;
box-shadow:000 2px rgba(0,0,0,0.15), 0 3px 10px rgba(0,0,0,0.3);
"></div>`,
className:"",
iconSize:[90,58],
iconAnchor:[45,58]
})

function SearchMap({pickUp, drop, onChange, onDistance}:props) {
  const [p1, setP1] = useState<[number, number]>()
  const [p2, setP2] = useState<[number, number]>()
  const [route, setRoute] = useState<[number, number][]>([])
  const [km, setKm] = useState<number | null>(0)
  const [ready, setReady] = useState(false)
  
  const goeCoding = async (q:string):Promise<[number, number] | null>=> {
    try {
      const {data} = await axios.get(`https://api.geoapify.com/v1/geocode/autocomplete`, {
                params: {
                    text:q.trim(),
                    apiKey:process.env.NEXT_PUBLIC_GEOAPI_API_KEY,
                    filter:"countrycode:in",
                    limit:1
                }
            })
      if(!data.features.length) return null
      const [lon, lat] = data.features[0].geometry.coordinates
      return [lat,lon]
    } catch (error) {
      console.log(error)
      return null
    }
  }

  const reverseGeoCoding = async (lat:number, lon:number)=> {
    const {data} = await axios.get(`https://api.geoapify.com/v1/geocode/reverse`, {
                    params:{
                        lat,
                        lon,
                        apiKey:process.env.NEXT_PUBLIC_GEOAPI_API_KEY,
                        filter:"countrycode:in"
                    }
                })
    if(!data.features.length) return;
      const p = data.features[0].properties
      return [p.name, p.street, p.city, p.state, p.country].filter(Boolean).join(",")
  }

  const loadRoute = async (p:[number, number], d:[number, number])=> {
    try {
      const {data} = await axios.get(`https://router.project-osrm.org/route/v1/driving/${p[1]},${p[0]};${d[1]},${d[0]}?overview=full&geometries=geojson`)
        if(!data.routes.length) return
        setRoute(data.routes[0].geometry.coordinates.map(([lon,lat]:number[])=>[lat,lon]))
        const distKm =+ ((data.routes[0].distance)/1000).toFixed(2)
        setKm(distKm)
        onDistance(distKm)
    } catch (error) {
      console.log(error)
    }
  }

  const dragPickUp = async (lat:number, lon:number)=> {
    const addr =await reverseGeoCoding(lat, lon)
    setP1([lat, lon])
    if(p2) {
      loadRoute([lat,lon],p2)
    }
    onChange?.(addr!, drop)
  }

  const dragDrop = async (lat:number, lon:number)=> {
    const addr =await reverseGeoCoding(lat, lon)
    setP1([lat, lon])
    if(p1) {
      loadRoute(p1,[lat,lon])
    }
    onChange?.(pickUp, addr!)
  }

  useEffect(()=>{
    setReady(false)
    if(pickUp && drop) {
      (async ()=>{
        const a = await goeCoding(pickUp)
        const b = await goeCoding(drop)
        if(!a || !b) {
          return
        }
        await loadRoute(a,b)
        setP1(a)
        setP2(b)
        setReady(true)
      })()
    }
  },[pickUp, drop])

  return (
    <div className='relative h-full w-full bg-zinc-100'>
        {p1 && p2 && <MapContainer
        style={{width:"100%", height:"100%"}} center={p1} zoom={13} zoomControl={false}>
            <TileLayer
            attribution='&copy; <a href="https://carto.com">"CARTO"</a> contributors'
            url="https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5ky5_1_fd88460180786e7e0f39565d"
            />
            <FitBound p1={p1} p2={p2}/>
            <Marker
            position={p1}
            icon={pickUpIcon}
            draggable
            eventHandlers={{
              dragend:e=>{
                const m = e.target.getLatLng()
                dragPickUp(m.lat, m.lng)
              }
            }}
            />
            <Marker
            position={p2}
            icon={dropIcon}
            draggable
            eventHandlers={{
              dragend:e=>{
                const m = e.target.getLatLng()
                dragDrop(m.lat, m.lng)
              }
            }}
            />

            {route?.length>0 && (
              <>
              <Polyline positions={route} pathOptions={{color:"#0a0a0a", weight:4, lineCap:"round", lineJoin:"round"}}/>
              </>
            )}
        </MapContainer>}
        <AnimatePresence>
          {!ready && (
            <motion.div
            initial={{opacity:1}}
            exit={{opacity:0}}
            transition={{duration:0.45}}
            className='absolute inset-0 z-999 bg-white/90 backdrop:blur-md flex flex-col items-center justify-center gap-4'
            >
              <div className='relative w-14 h-14 flex items-center justify-center'>
                <motion.div
                animate={{rotate:360}}
                transition={{duration:1.1, repeat:Infinity, ease:"linear"}}
                className='absolute inset-0 rounded-full border-2 border-transparent border-t-zinc-900'
                />
                <motion.div
                animate={{rotate:-360}}
                transition={{duration:1.8, repeat:Infinity, ease:"linear"}}
                className='absolute inset-0 rounded-full border border-transparent border-t-zinc-300'
                />
                <MapPin size={15} className='text-zinc-800'/>
              </div>
              <div className='text-center'>
                <p className='text-zinc-900 text-xs font-black tracking-[0.22em] uppercase'>Loading Map</p>
                <p className='text-zinc-400 text-[10px] font-medium tracking-wider mt-0.5'>Ploting your route...</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {ready && km!==null && (
            <motion.div
            initial={{opacity:0, y:8, scale:0.95}}
            animate={{opacity:1, y:0, scale:1}}
            exit={{opacity:0}}
            transition={{duration:0.4, ease:[0.22, 1, 0.36, 1]}}
            className='absolute bottom-20 left-4 z-500 flex items-center gap-2 bg-white 
            border border-zinc-200 px-3.5 py-2 rounded-xl shadow-lg'
            >
              <Navigation2 size={13} className='text-zinc-900'/>
              <span className='text-zinc-900 text-xs font-bold'>{km} km</span>
              <span className='w-px h-3 bg-zinc-200'/>
              <span>~{Math.max(3, Math.round((km / 25) * 60))} min</span>
            </motion.div>
          )}
        </AnimatePresence>
    </div>
  )
}

export default SearchMap