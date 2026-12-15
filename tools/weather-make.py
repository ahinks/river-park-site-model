import json,subprocess,datetime,sys
raw=subprocess.run(['curl','-s','-m','30','-A','site-model-weather','https://forecast.weather.gov/MapClick.php?lat=42.0554&lon=-72.4526&FcstType=json'],capture_output=True,text=True).stdout
j=json.loads(raw); o=j['currentobservation']; d=j['data']; t=j['time']
def num(x):
    try: v=float(x); return int(v) if v.is_integer() else v
    except: return None
g=num(o.get('Gust')); g=None if not g else g
out={"kind":"rp-weather","v":1,"at":datetime.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%SZ'),"src":"National Weather Service, forecast.weather.gov point forecast for 42.0554,-72.4526",
 "station":o.get('name'),"obs_time":o.get('Date'),"temp_f":num(o.get('Temp')),"dew_f":num(o.get('Dewp')),"rh":num(o.get('Relh')),"wind_mph":num(o.get('Winds')),"wind_dir":num(o.get('Windd')),"gust_mph":g,
 "weather":o.get('Weather'),"vis_mi":num(o.get('Visibility')),"pres_inhg":num(o.get('SLP')),
 "periods":[{"name":t['startPeriodName'][i],"label":t['tempLabel'][i],"temp_f":num(d['temperature'][i]),"short":d['weather'][i],"pop":num(d['pop'][i])} for i in range(6)]}
open('/tmp/weather.json','w').write(json.dumps(out,separators=(',',':'))); print(json.dumps(out)[:300])
