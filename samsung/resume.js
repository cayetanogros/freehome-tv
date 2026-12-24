// Samsung resumes suspended apps without loading index.html again.
function resumeFavorites(){
 if(document.hidden || draft || portField || editing || scheduleDraft ||
    !gallery.hidden || !editor.hidden || !profilesBox.hidden || cinema)return
 choosingWall=false
 portEdit=-1
 tab=0
 render()
 grid.firstElementChild?.focus()
 resetInterface()
 armIdle()
}
document.addEventListener('visibilitychange',resumeFavorites)
