import { packs } from './pack-index.js';

// Furby-ReConnect CDN, 524043e, output/live/dlc. MP4 duration (rounded)
// and SHA-256 integrity digest. Media is shared across English packs.
const media = {
  bestdayofmylife:[33,'TwpH4/YDYA3gRIArfY9g6MOq/DWcHXvoWiodUjuOahI='],
  bestsong:[26,'mH7SrwbSBlIHDdrlW1fChf8drFfRB1yEtsdQg6lH47o='],
  besttimeever:[32,'E75Tdd/IxqT1ALR5FCQns6w8oviIjiXuTkkI00qmeHU='],
  birthdaycake:[33,'+76+ENBd1+Hx6c/7Rdw2HTmppy1XDgTiErmdITXkMww='],
  bulldogcowboy:[34,'luu4qjkpBpjV8zS3eThzgnGTFgwiW984Q/ocJcM9FWs='],
  cakebytheocean:[32,'Y4JhNzMIqiDoQ7SRdaPv9PSbgBaE46+c7hyeeIMTL0c='],
  callmemaybe:[33,'9ik4uLu/7HOjfmP+FV+ULUmXbxXSqSliiWfLv8LZn0A='],
  catplayssoccergoalie:[25,'axAdBy0YCqMu0zt8Z3iQluE9uLZJsdtWiaa+fHbRjAc='],
  catsing:[38,'ZRb46Tc5HNkWMTR//sUhIa8i1EGu1WtQ3NehC6Ip7bs='],
  cheapthrills:[32,'drEwWJCyOUPrB0Fu0jpvLx7IXKvmenTtZH3EHNho+dc='],
  corgihop:[31,'HmdXmhMBJH4s+ZqfYOHXMOpIVYWN51Qojk4TCx8dAoA='],
  doghand:[34,'3QuUTzD21bkVe+IRq0nodvDu39UqcYfqfaPV+meqjg4='],
  dogpancake:[15,'/+vc6ztYsooEphJRGuVzs1eoOJP6MlosI/Vj/vJq3NY='],
  dogsteals:[27,'+FR97iR6KCJplT1STN/Ln4avjQsSeIB63kNc25n1I58='],
  down:[32,'s0ZzBPaMYZiL+hIjBgdScnrfDnNnxZcwUuRXIOXvmck='],
  gangnamstyle:[32,'6e5UVHa5V9y2TXgNaXFaemSJqphmDQ/AxJQZLVJbP7U='],
  gorilla:[37,'9/pXpuEPFJhJScu2tu1IpmLDJ1VPgHAVRZ9YledTwyA='],
  grandmadrummer:[31,'vrPuAOGlySLniA7ZWgrZ04a7jrqYgg7tZcWISNqE7jY='],
  hanazuki:[33,'ZH5RkZGoL3J0Ztd6iu+IXP0QlSOjYmkhwfKOnBqaEZA='],
  hohey:[32,'qUrWmVw20kXdlOQ98QaJxq5rsaUyYgr71+HElnpaQuo='],
  iknowwhatyoudid:[30,'JgI/J2wTIjn9+0rFu/kGDyyFDrxKgiAxCkw+fvI5sLg='],
  jinglebellrock:[31,'CxWkT60Jfc/zDNvYBU0nOAL/6Us8D5s9Y+IBk29EY4Y='],
  justlikefire:[31,'csVWhhdCxif94xydnZozncd6MpLIZvyL2oz75cvD4uQ='],
  lumberjack:[30,'DNU4SN5qp7EqenLv3e0HSSD3cSyHtv3mPzMogBBZ7DA='],
  makesomenoise:[30,'p7p2ml0DX0KbjfrJZcrCpg/SHp47hqZNuCRvmOBE7yw='],
  monstermash:[30,'FNxXviOkf0HZGDBCNLTwpRNos+wZQoJEAsj+MQLNn+k='],
  no:[30,'frVlqzONv2iO1IO7sOMmWB494/efcdZlfQVuYCcpbdc='],
  partyrock:[32,'P1/ONWMwhy+CTWAKyL1+e1ZkYDCYIuxMToUC2Apdlhc='],
  pingpong:[33,'3nVnuhndrzYMKoCQ01s176JJO9cIoH8izGGxfliguos='],
  piratecaptain:[28,'XlMhxEYf1jFqFD9RD9YJWNFJFD6ICRsQu8R+irforVM='],
  stay:[32,'CHJEhLUQte8E5/k469Ijbc8SaHItnabhkzAUl2ugddQ='],
  stillintoyou:[32,'007+grU5V68vaZX6+keymJ4jfYqJDLhFbh2MAtdDbvI='],
  superfurb:[47,'AYbHQopIftBruNik83pwRfaNE5PJ5HZ2uuGbGpa0lq4='],
  thesign:[32,'4FGtKtaM5Z3rrOhcs/3z+YdmQ0sEFfchm1u9emKAT58='],
  ucanttouchthis:[30,'k9LQAzAInGlvwv84nist/j7cGQU3lw67wUgnahTr6cI='],
};

// One row per pack in sub-index order. Use only unambiguous English
// sequences with matching timings across catalogues. followMovie handles
// the final 99.9 event on ended, so only in-video times are listed here.
const schedules = {
  TU011010:[
    ['grandmadrummer',[1.02,10.97,15.94,21.18]],
    ['cakebytheocean',[0.23,16.33]],
    ['justlikefire',[0,11.85]],
    ['catplayssoccergoalie',[1.44,7.53,13.83,19.34]],
    ['partyrock',[0.53,15.74]],
  ],
  TU010950:[
    ['dogsteals',[0.45,7.63,16.71,21.06]],
    ['thesign',[0.2,10.19]],
    ['iknowwhatyoudid',[0.07,19.75]],
    ['grandmadrummer',[1.02,10.97,15.94,21.18]],
    ['cakebytheocean',[0.48,16.58]],
  ],
  TU010600:[
    ['corgihop',[0.39,3.08,13.47,19.75]],
    ['stay',[0.54,11.97]],
    ['cheapthrills',[0.28,11.24]],
    ['dogsteals',[0.45,7.63,16.71,21.06]],
    ['thesign',[0.2,10.19]],
  ],
  TU011880:[
    ['hanazuki',[1.02,5.18,17.84,27.59]],
    ['callmemaybe',[0.86,16.93]],
    ['thesign',[0.01,10.19]],
    ['birthdaycake',[0.11,11.89,22.09,25.51]],
    ['gangnamstyle',[0.5,16.4]],
  ],
  TU011920:[
    ['birthdaycake',[0.11,11.89,22.09,25.51]],
    ['gangnamstyle',[0.5,16.4]],
    ['cakebytheocean',[0.57,16.8]],
    ['piratecaptain',[2.5,11.7,15.8,21.0]],
    ['bestdayofmylife',[0.45,11.3]],
  ],
  TU012640:[
    ['piratecaptain',[2.5,11.7,15.8,21.0]],
    ['bestdayofmylife',[0.45,11.3]],
    ['partyrock',[0.86,15.74]],
    ['dogpancake',[0.37,4.14,8.21,11.53]],
    ['hohey',[1.87,17.6]],
  ],
  TU012700:[
    ['dogpancake',[0.37,4.14,8.21,11.53]],
    ['hohey',[1.87,17.6]],
    ['monstermash',[0.75,15.24]],
    ['pingpong',[0.85,13.09,18.46,27.0]],
    ['no',[0.35,21.05]],
  ],
  TU012720:[
    ['pingpong',[0.85,13.09,18.46,27.0]],
    ['no',[0.35,21.05]],
    ['makesomenoise',[0.35,14.2]],
    ['bulldogcowboy',[0.48,9.1,14.78,27.82]],
    ['ucanttouchthis',[0.35,14.8]],
  ],
  TU012750:[
    ['bulldogcowboy',[0.48,9.1,14.78,27.82]],
    ['ucanttouchthis',[0.35,14.8]],
    ['jinglebellrock',[0.1,15.77]],
    ['lumberjack',[0,6.62,15.05,20.79]],
    ['down',[0.53,17.19]],
  ],
  TU012760:[
    ['lumberjack',[0,6.62,15.05,20.79]],
    ['jinglebellrock',[0.1,15.77]],
    ['besttimeever',[0.9,18.63]],
    ['corgihop',[0.39,3.08,13.47,19.75]],
    ['stillintoyou',[0.5,14.74]],
  ],
  TU022140:[
    ['bestsong',[0.28,16.41]],
    ['gorilla',[0.96,12.68,18.78,28.82]],
    ['catsing',[0.4,6.9,12.35,16.72]],
    ['superfurb',[1.11,16.36,27.67,37.89]],
    ['doghand',[0.93,13.71,18.32,28.28]],
  ],
};

export const programmes = new Map();
const titles = new Map();
for (const [id,schedule] of Object.entries(schedules)) {
  programmes.set(id,schedule.map(([file,cues],index)=>{
    if (!titles.has(file)) {
      const [seconds,hash] = media[file];
      const [title] = packs.get(id).clips[index];
      titles.set(file,{file,seconds,hash,title,tracks:new Map()});
    }
    const movie = titles.get(file);
    movie.tracks.set(id,{index,cues});
    return movie;
  }));
}
export const movies = [...titles.values()];
