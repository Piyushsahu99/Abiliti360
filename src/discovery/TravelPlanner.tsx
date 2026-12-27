import { useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Route, ArrowUpRight } from "lucide-react";
import "./travel-map.css";

export const venueTypes = ["Public transport", "Hospital or clinic", "Education", "Equipment provider", "Government office", "Public toilet", "Community or NGO", "Other public venue"];
const searches = ["Railway stations", "Bus stations", "Wheelchair and assistive equipment providers", "Public toilets", "Hospitals", "Government disability support offices", "Accessible hotels"];
const officialPlaces = [
  {name:"ALIMCO registered office",city:"Kanpur",address:"G.T. Road, Naramau, Kanpur 209217, Uttar Pradesh",source:"https://alimco.in/WriteReadData/UserFiles/file/2024-25_New.pdf#page=6"},
  {name:"Pt. Deendayal Upadhyaya National Institute for Persons with Physical Disabilities",city:"New Delhi",address:"4 Vishnu Digamber Marg, New Delhi 110002",source:"https://depwd.gov.in/en/organization/national-institutes/"},
  {name:"National Institute for the Empowerment of Persons with Intellectual Disabilities",city:"Secunderabad",address:"Manovikas Nagar, Bowenpally, Secunderabad 500009, Telangana",source:"https://depwd.gov.in/en/organization/national-institutes/"},
  {name:"National Institute for Empowerment of Persons with Multiple Disabilities",city:"Chennai",address:"East Coast Road, Muttukadu, Kovalam Post, Chennai",source:"https://depwd.gov.in/en/organization/national-institutes/"},
];
export type Point = { id: string; name: string; latitude: number; longitude: number };

export const mapsSearch = (query: string) => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
export function mapsDirections(destination: string, mode?: string) {
  return "https://www.google.com/maps/dir/?" + new URLSearchParams({api:"1",destination,...(mode ? {travelmode:mode} : {})}).toString();
}
export function pointFor(row: {id:string; venue:string; latitude?:string; longitude?:string}): Point | undefined {
  if (!row.latitude || !row.longitude) return;
  const latitude = Number(row.latitude), longitude = Number(row.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 6 || latitude > 38 || longitude < 67 || longitude > 98) return;
  return {id:row.id,name:row.venue,latitude,longitude};
}
export function distanceKm(a: {latitude:number; longitude:number}, b: {latitude:number; longitude:number}) {
  const rad = Math.PI/180;
  const h = Math.sin((b.latitude-a.latitude)*rad/2)**2 + Math.cos(a.latitude*rad)*Math.cos(b.latitude*rad)*Math.sin((b.longitude-a.longitude)*rad/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function PublicMap({ points = [] }: { points?: Point[] }) {
  const [selected,setSelected] = useState("");
  const [show,setShow] = useState(false);
  const pin = points.find(p => p.id === selected) || points[0];
  const bbox = pin ? [pin.longitude-.025,pin.latitude-.02,pin.longitude+.025,pin.latitude+.02].join(",") : "67,6,98,38";
  const params = new URLSearchParams({bbox,layer:"mapnik",...(pin ? {marker:pin.latitude+","+pin.longitude} : {})});
  const external = pin ? "https://www.openstreetmap.org/?mlat="+pin.latitude+"&mlon="+pin.longitude+"#map=15/"+pin.latitude+"/"+pin.longitude : "https://www.openstreetmap.org/#map=5/22/82";
  return <section className="travel-map-panel" aria-label="Interactive public venue map">
    <h3><MapPin aria-hidden="true" size={20}/> Public venue map</h3>
    <p>{points.length ? "Choose a moderator-published venue pin. The coordinates are member-reported, not independently verified." : "Explore the India map. No published venue coordinates are available for this view."}</p>
    {points.length > 0 && <label>Choose public venue pin<select aria-label="Choose public venue pin" value={pin?.id || ""} onChange={e => setSelected(e.target.value)}>{points.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    <div className="travel-map-actions">
      <button type="button" className="secondary" aria-expanded={show} onClick={() => setShow(!show)}>{show ? "Hide interactive map" : "Load interactive map"}</button>
      <a href={external} target="_blank" rel="noreferrer">Open in OpenStreetMap <ArrowUpRight size={16} aria-hidden="true"/></a>
    </div>
    {show ? <iframe className="travel-map-frame" title={pin ? "OpenStreetMap of "+pin.name : "OpenStreetMap of India"} src={"https://www.openstreetmap.org/export/embed.html?"+params.toString()} loading="lazy" referrerPolicy="no-referrer" /> : <p>Map loads from OpenStreetMap only when requested. You can use the place list and directions links instead.</p>}
    <p className="travel-map-note">Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>. Map position does not establish step-free access.</p>
  </section>;
}

export default function TravelPlanner({ showMap = true }: { showMap?: boolean }) {
  const [city,setCity] = useState("");
  const [category,setCategory] = useState(searches[0]);
  const [destination,setDestination] = useState("");
  const [mode,setMode] = useState("transit");
  const validCity = /^[\p{L}\p{M} .'-]{2,50}$/u.test(city.trim());
  const query = [destination.trim() || category,city.trim(),"India"].join(", ");
  const companion = "/assistance?"+new URLSearchParams({topic:"Travel companion",...(validCity ? {city:city.trim()} : {})});
  return <section className="travel-map-panel journey-planner" aria-label="Accessible travel planner">
    <div className="travel-map-heading"><span className="travel-map-icon"><Route size={25} aria-hidden="true"/></span><div><h2>Plan your journey</h2><p>Search real public places, compare directions and arrange voluntary travel assistance.</p></div></div>
    <div className="travel-map-fields">
      <label>City or town<input value={city} maxLength={50} onChange={e=>setCity(e.target.value)} placeholder="e.g. Kanpur"/></label>
      <label>Find a public place<select value={category} onChange={e=>setCategory(e.target.value)}>{searches.map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Public destination (optional)<input value={destination} maxLength={100} onChange={e=>setDestination(e.target.value)} placeholder="e.g. railway station or campus"/></label>
      <label>Travel mode<select value={mode} onChange={e=>setMode(e.target.value)}><option value="transit">Public transport</option><option value="driving">Car / taxi</option><option value="walking">Walking (not verified accessible)</option></select></label>
    </div>
    <p>Enter public places only, not a home address. Search and directions open Google Maps with your chosen public query; your starting point can be entered there. Abiliti360 does not save the search.</p>
    {city.trim() && !validCity && <p role="status">Enter a city name using letters, spaces or punctuation.</p>}
    <div className="travel-map-actions">
      {validCity ? <a className="primary" href={mapsSearch(query)} target="_blank" rel="noreferrer">Search Google Maps <ArrowUpRight size={16} aria-hidden="true"/></a> : <span className="travel-map-note">Enter a city to search.</span>}
      {validCity && destination.trim() && <a className="secondary" href={mapsDirections(query,mode)} target="_blank" rel="noreferrer">Open directions <ArrowUpRight size={16} aria-hidden="true"/></a>}
      <Link className="secondary" to={companion}>Request travel companion</Link>
      <Link to="/map">Community access reports</Link>
    </div>
    <p className="travel-map-note">Routes and search results come from external maps; wheelchair access, lifts, accessible vehicles and current availability are not guaranteed. Confirm before travelling.</p>
    <section className="travel-map-panel official-directory" aria-label="Official disability support locations">
      <h3>Official disability support locations</h3>
      <p>Public addresses from ALIMCO and the Department of Empowerment of Persons with Disabilities. These are directory references, not accessibility inspections or appointment availability.</p>
      <div className="travel-map-fields">
        {officialPlaces.filter(place => !validCity || place.city.toLowerCase().includes(city.trim().toLowerCase())).map(place => <article className="official-place" key={place.name}>
          <h4>{place.name}</h4><p>{place.address}</p>
          <div className="travel-map-actions"><a href={mapsSearch(place.name+", "+place.address+", India")} target="_blank" rel="noreferrer">Find on map <ArrowUpRight size={16} aria-hidden="true"/></a><a href={place.source} target="_blank" rel="noreferrer">Official source</a></div>
        </article>)}
      </div>
      {validCity && !officialPlaces.some(place => place.city.toLowerCase().includes(city.trim().toLowerCase())) && <p>No selected official directory entry for this city. Try the map search or the national institute directory.</p>}
      <a href="https://depwd.gov.in/en/organization/national-institutes/" target="_blank" rel="noreferrer">Browse all national institutes <ArrowUpRight size={16} aria-hidden="true"/></a>
    </section>
    {showMap && <PublicMap/>}
  </section>;
}

