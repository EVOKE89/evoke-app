/* EVOKE V8.5 calendar: date arithmetic in event-local calendar days; UTC for timed exports. */
(function(root){'use strict';
 const DAY=86400000, ZONE='America/Winnipeg';
 function validDate(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s<'1900-01-01'||s>'2100-12-31')return false;const d=new Date(s+'T00:00:00Z');return !isNaN(d)&&d.toISOString().slice(0,10)===s;}
 function shift(s,n){if(!validDate(s))throw Error('Invalid calendar date');return new Date(Date.parse(s+'T00:00:00Z')+n*DAY).toISOString().slice(0,10);}
 function dateParts(t,zone=ZONE){const p=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(t);return Object.fromEntries(p.map(x=>[x.type,x.value]));}
 function today(t=new Date()){const p=dateParts(t);return `${p.year}-${p.month}-${p.day}`;}
 function range(e){const s=e.startDate||e.date, end=e.endDate||s;return validDate(s)&&validDate(end)&&end>=s&&Date.parse(end)-Date.parse(s)<=31*DAY?{start:s,end}:null;}
 function phase(e,day=today()){const r=range(e);return e.cancelled?'cancelled':e.scheduleConflict?'unknown':!r?'unknown':day<r.start?'before':day>r.end?'after':'during';}
 function monday(s){return shift(s,-((new Date(s+'T00:00:00Z').getUTCDay()+6)%7));}
 function days(anchor,mode){const first=mode==='week'?monday(anchor):monday(anchor.slice(0,7)+'-01');return Array.from({length:mode==='week'?7:42},(_,i)=>shift(first,i));}
 function step(anchor,mode,n){if(mode==='week')return shift(anchor,7*n);const d=new Date(anchor.slice(0,7)+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+n);return d.toISOString().slice(0,10);}
 function onDay(e,day){const r=range(e);return !!r&&r.start<=day&&r.end>=day;}
 function timeOK(t){return typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);}
 // Convert a known wall-clock time; reject a skipped DST time, choose earlier offset on repeated hour.
 function localUTC(day,time){if(!validDate(day)||!timeOK(time))return null;const naive=Date.parse(day+'T'+time+':00Z');for(let h=4;h<=8;h++){const d=new Date(naive+h*3600000),p=dateParts(d);if(`${p.year}-${p.month}-${p.day}`===day&&`${p.hour}:${p.minute}`===time)return d;}return null;}
 function utc(d){return d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');}
 function esc(s){return String(s??'').replace(/\\/g,'\\\\').replace(/\r\n|\r|\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');}
 function fold(s){let out='',line='',len=0;for(const c of s){const n=new TextEncoder().encode(c).length;if(len+n>75){out+=line+'\r\n';line=' ';len=1;}line+=c;len+=n;}return out+line;}
 function ics(e,{alarm=false,now=new Date()}={}){const r=range(e);if(!r||e.cancelled||e.scheduleConflict)throw Error('Confirm the event schedule before exporting.');const id=String(e.id||'');if(!/^[A-Za-z0-9_-]{1,120}$/.test(id))throw Error('Invalid event identifier');const start=localUTC(r.start,e.startTime),end=localUTC(r.end,e.endTime);if(timeOK(e.startTime)&&!start)throw Error('The listed start time is ambiguous or invalid; confirm it with the organizer.');const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EVOKE//Experience Calendar V8.5//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+id+'@myevoke.com','DTSTAMP:'+utc(now),'SUMMARY:'+esc(e.title),'LOCATION:'+esc([e.venue,e.city].filter(Boolean).join(', '))];
 if(start){lines.push('DTSTART:'+utc(start));if(end&&end>start)lines.push('DTEND:'+utc(end));else if(r.end!==r.start){throw Error('Multi-day event has no reliable ending time. Confirm its schedule first.');}}
 else lines.push('DTSTART;VALUE=DATE:'+r.start.replace(/-/g,''),'DTEND;VALUE=DATE:'+shift(r.end,1).replace(/-/g,''));
 lines.push('DESCRIPTION:'+esc((start?'Event time: Manitoba Central Time.':'Time not confirmed; calendar date only.')+' Confirm details with the organizer. This is a one-time export, not a live subscription.\n'+(e.sourceUrl||'')));
 if(alarm)lines.push('BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:'+esc('EVOKE: '+e.title),'END:VALARM');lines.push('END:VEVENT','END:VCALENDAR');return lines.map(fold).join('\r\n')+'\r\n';}
 const api={validDate,shift,today,range,phase,days,step,onDay,localUTC,ics};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.EvokeCalendar=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
