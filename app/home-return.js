// webOS brings the normal full-screen CARD forward itself (handlesRelaunch=false).
// Only an explicit Home request discards unfinished navigation.
function freshHome(event){
 let params=event.detail
 try{
  if(!params || (!params.cytvHome && !params.launchParams))
   params=window.webOSSystem?.launchParams||window.PalmSystem?.launchParams||params
  params=params?.launchParams||params
  if(typeof params==='string')params=JSON.parse(params)
 }catch{return}
 if(params?.cytvHome?.reason!=='home')return
 if(cinema)wake()
 if(!gallery.hidden)leaveGallery()
 if(sceneNameInput)finishRename(false)
 if(scheduleDraft)closeSchedule(false)
 if(!profilesBox.hidden)closeProfiles()
 if(editing)endCustom(false)
 if(!editor.hidden)closeEditor()
 if(!phone.hidden)stopPhone()
 renewal.dismiss()
 choosingWall=false;portField=null;portEdit=-1
 draft=null
 tab=0
 render()
 grid.firstElementChild?.focus()
 resetInterface()
 armIdle()
}
document.addEventListener('webOSRelaunch',freshHome)
