/***
   cfm_view3d.js
***/

// Pending request for a shareable link from the 3D viewer.
var pendingShare3D = null;

function cancelShare3Dview() {
  if (pendingShare3D !== null) {
    clearTimeout(pendingShare3D.timeout);
    pendingShare3D = null;
  }
}

var VIEW3D_tb = {
  "3dview": [
       { 'id':1,
         'name': '3D Navigation',
         'description': '<b>Rotate in 3D:</b> left click<br><b>Translate:</b> shift key+left click<br> <b>Zoom in/out:</b> mouse scroll wheel'},
       { 'id':2,
         'name': 'Show Wireframe',
         'description': 'Selects the rendering mode for fault surfaces: Solid Surface, Wireframe or Surface with Wireframe overlay'},
       { 'id':3,
         'name': 'Hide Recent EQ',
         'description': 'Show/Hide Recent quakes'},
       { 'id':4,
         'name': 'Relocated Seismicity Off',
         'description': 'Show/Hide relocated seismicity'},
       { 'id':5,
         'name': 'Hide Traces',
         'description': 'Show/Hide Fault traces and upper tiplines of Blind faults'},
       { 'id':6,
         'name': 'Hide Coastline',
         'description': 'Show/Hide California outline and coastline'},
       { 'id':7,
         'name': 'Hide Bounds',
         'description': 'Show/Hide Bounding Box around the selected faults'},
       { 'id':8,
         'name': 'Hide Legend',
         'description': 'Show/Hide the Legend<br>Colored boxes in the legend can be clicked on to change surface color<br>Slider bar controls opacity from 0.1 to 1.0<br>Click on the fault name in the legend to toggle on/off surface visibility'},
       { 'id':9,
         'name': 'Show Mapview',
         'description': 'Return to the original mapview orientation zoomed to selected faults'},
       { 'id':10,
         'name': 'Close',
         'description': 'Close the 3D view'},
       { 'id':11,
         'name': 'Shrink',
         'description': 'Shrink to a smaller screen view'},
       { 'id':12,
         'name': 'Reset',
         'description': 'Refresh the 3D view to the default mapview orientation' },
       { 'id':13,
         'name': 'New Window',
         'description': 'Duplicate the 3D view in a different window' },
       { 'id':14,
         'name': 'Save Image',
         'description': 'Save a png copy of current 3D view (no legend)' },
       { 'id':15,
         'name': 'Copy Link',
         'description': 'Share a link to current 3D view' },
       { 'id':16,
         'name': 'Help',
         'description': 'Display this information table'},
       { 'id':17,
         'name': 'Orientation Marker',
         'description': 'Green arrow points toward the North<br>Pink points east'},
       { 'id':18,
         'name': 'Disclaimer',
         'description': '<p>This viewer is intended to provide potential CFM users with a quick and convenient way to view CFM fault surfaces in their native 3D environment (UTM zone 11s). This tool not designed to replace fully functional CAD software. Refer to the <a href="https://www.scec.org/research/cfm">CFM homepage</a> for information about recommended software.</p><p>This tool currently does not have the ability to plot 3D axes, and a map scale in 3D is not useful because any scale would only be valid at one given distance from the viewer. Faults in the CFM extend to the approximate base of the seismogenic zone (max depth of earthquakes), which is approximately 15 – 20 km depth in most southern California regions.</p><p>For location purposes, the 3D viewer shows all CFM fault traces in pink, blind fault upper tip lines in orange, and the coastline and state boundaries in black. In the bottom right corner, the green arrow points North, pink points East, and yellow points up vertically.</p><p>Learning to navigate in 3D takes some practice, so if you get lost or disoriented, try clicking on the “Show Mapview” button in the top right corner to reset to the original mapview.</p>'},
        ]
};

function getCurrent3dState() {
  let state={ "trace":track_trace, "shore":track_shore, "recenteq":track_recenteq, "legend":track_legend, "seismicity":track_seismicity, "repr":track_representation, "bounds":track_bounds, "full":track_full};
   return JSON.stringify(state);
}

function setup_info3dTable() {
   var tb=VIEW3D_tb['3dview'];
   var cnt=tb.length-1;
   var i;
   var tbhtml="<div class=\"ucvm-table\"><table>";
   tbhtml=tbhtml+"<thead><tr><th style=\"width:10vw\">Name</th><th style=\"width:40vw\"><b>Description</b></th></tr></thead><tbody>";

   for( i=0; i<cnt; i++) {
     var item=tb[i];
     var mname=item['name'];
     var descript=item['description'];
     var t="<tr><td style=\"width:6vw\">"+mname+"</td><td style=\"width:40vw\">"+descript+"</td></tr>";
     tbhtml=tbhtml+t;
   }
   tbhtml=tbhtml+"</tbody></table></div>";

   var html=document.getElementById('info3dTable-container');
   html.innerHTML=tbhtml;
}

var skip_warning=false;
function setup_warn3dTable() {
   var tb=VIEW3D_tb['3dview'];
   var last=tb.length-1;
   var tbhtml="<div class=\"ucvm-table\"><table>";
   tbhtml=tbhtml+"<thead></thead><tbody>";

   // grab from first, and last
   var item=tb[0];
   var mname=item['name'];
   var descript=item['description'];
   var t="<tr><td style=\"width:60vw;\"><b>3D Navigation Instructions</b><br>"+descript+"</td></tr>";
   tbhtml=tbhtml+t;

   var item=tb[last];
   var mname=item['name'];
   var descript=item['description'];
   var t="<tr><td style=\"width:30vw\"><b>Intended Uses and Limitations</b><br>"+descript+"</td></tr>";
   tbhtml=tbhtml+t;

   tbhtml=tbhtml+"</tbody></table></div>";

   var html=document.getElementById('warn3dTable-container');
   html.innerHTML=tbhtml;
}


/*** iframe housekeeping ***/

/***
  viewUID=uid&viewerType=viewerType&fileURL=[file1, file2]&name=[name1, name2]&filePATH=[path]
***/
function set_PARAMS(params) {
//window.console.log("set regular params "+params);
  $('#params3D').attr('src',params);
}
function get_PARAMS() {
  var pparams=$('#params3D').attr('src');
  return pparams;
}

/***
  name=[name1,name2]&ts=ts&ptype="main3d"
***/
function set_SHARE_PARAMS(sparams) {
  $('#params3Dshare').attr('src',sparams);
}
function get_SHARE_PARAMS() {
  var sparams=$('#params3Dshare').attr('src');
  return sparams;
}

/*
model=CFM7_preferred_db&viewTrace=CFM7.0_traces.utm&viewBlind=CFM7.0_blind.utm&viewUID=1752626777&viewerType=CFM&fileURL=[native/BNRA-SDVZ-MULT-Southern_Death_Valley_fault-CFM6.ts,native/CRFA-BPPM-LKWV-Lockwood_Valley_fault-CFM2.ts,native/GVFA-CGVT-ENGH-Great_Valley-CFM7.ts,native/SFBY-LPFZ-LVRV-Las_Positas-CFM7.ts,native/SFBY-NCRH-SLCR-Silver_Creek-CFM7.ts,native/SFBY-SAFZ-NPEN-San_Andreas-CFM7.ts,native/SFBY-SAFZ-STCL-Monte_Vista_Shannon-CFM7.ts]&name=[Southern Death Valley fault,Lockwood Valley fault,Great Valley thrust (English Hills),Las Positas fault,Silver Creek fault,San Andreas fault,MonteVista-Shannon fault]&filePATH=[https://s3-us-west-2.amazonaws.com/files.scec.org/s3fs-public/projects/cfm/CFM7/7.0/preferred/]&viewEQ=[{"lat":43.285,"lon":-126.7102,"easting":"685775.93","northing":"4795010.26","depth":10,"mag":4.2,"id":"us7000qalq","loc":"187 km W of Bandon, Oregon"}]
*/

function show3dView(urls,nstr,path,nlstr,eqstr) {
// set it once
  viewUID = Math.floor( $.now()/1000 ); // in seconds
  cancelShare3Dview();

  reset_search_selection();

  resetLegend3Dview();
  resetRepr3Dview();
  resetQuake3Dview();
  resetBounds3Dview();
  resetExpand3Dview();
  resetShore3Dview();
  resetTrace3Dview();

  $('#modal3D').modal('show');

// urls causing problem when it is too large
// prepend with trace and blind utm file name
  let mytrace=getMyTrace(currentModel);
  let myblind=getMyBlind(currentModel);

  let params="model="+currentModel+"&viewTrace="+mytrace+"&viewBlind="+myblind;

  if(path == undefined) {
     params=params+"&viewUID="+viewUID+"&viewerType="+viewerType+"&fileURL="+urls+"&name="+nstr;
     } else {
       params=params+"&viewUID="+viewUID+"&viewerType="+viewerType+"&fileURL="+urls+"&name="+nstr+"&filePATH="+path;
  }

  if(eqstr !=null) {
     params=params+"&viewEQ="+eqstr;
  }

  let externalTS=get_external_TS();
  if(externalTS &&  externalTS != null) {
     params=params+externalTS;
  }


  set_PARAMS(params);

//  alert(currentModel);

  //name=[name1,name2]&ts=ts&ptype="main3d"
  //let ABB='?abb=\["SSNF"\]';

  // If there is nlstr == "", too many faults selected,
  // should not show shareLink
  if(nlstr != "[]") {
    let NAME='?model='+currentModel+'&name='+nlstr;
    let TS='&ts="'+use_download_set+'"';
    let PTYPE='&ptype="main3d"';
    let share_params=NAME+TS+PTYPE;
	  //eventid={"recenteq":["ci40699207","ci41249424"]}
    if(eqstr !=null) {
       let eqlist=recentEQ_makeIDList();
       share_params=share_params+"&eventid="+eqlist;
    }
    set_SHARE_PARAMS(share_params);
    } else {
      set_SHARE_PARAMS("");
  }

  let plen=params.length;
  if(plen > 1000) {
window.console.log(">>> params too long");
    $('#view3DIfram').attr('src',"cfm_3d.html?2Long");
    } else {
window.console.log(">>>"+params);
      $('#view3DIfram').attr('src',"cfm_3d.html?"+params);
  }
}

function sendParams3Dview() {
  let params=get_PARAMS();
  let iwindow=document.getElementById('view3DIfram').contentWindow;
  let  eparams=encodeURI(params);

window.console.log("SERVER >>> post param to iframe");
//window.console.log(">>>"+eparams);
  iwindow.postMessage({call:'fromSCEC param',value:eparams},"*");
}

function sendCamera3Dview(myCamera) {
  let iwindow=document.getElementById('view3DIfram').contentWindow;
  let ecamera=encodeURI(myCamera);
window.console.log("SERVER >>> post camera info to iframe");
  iwindow.postMessage({call:'fromSCEC camera',value:ecamera},"*");
}

function sendDone3Dview(note) {
  let iwindow=document.getElementById('view3DIfram').contentWindow;
window.console.log("SERVER >>> post done to iframe");
  iwindow.postMessage({call:'fromSCEC done',value:note},"*");
}

window.addEventListener("DOMContentLoaded", function () {
  // Includes the close button, Escape, backdrop and Help.
  $('#modal3D').on('hide.bs.modal', cancelShare3Dview);

  window.addEventListener('message', function(event) {

    var origin = event.origin;
    if (origin != "http://localhost:8084" 
	     && origin != "http://moho.scec.org"
             && origin != "https://moho.scec.org" 
             && origin != "https://central.scec.org" 
             && origin != "https://stress.scec.org") {
        window.console.log("SERVER <<< bad message origin:", origin);
        return;
    }

    if (typeof event.data == 'object' && event.data.call=='from3DViewer') {
        if(event.data.value == "send params") {
window.console.log(" to-SERVER <<< send params");
          sendParams3Dview();
          return;
        }
        if(event.data.value == "done with loading traces") {
window.console.log(" to-SERVER <<< turn off load spinner");
          hideSpinnerById('spinIconFor3D');
//          document.getElementById('spinIconFor3D').style.display = "none";
          // plot3d in iframe is all up and ready
          presetPlot3d_first();
          return;
        }
        if(event.data.value == "start loading") {
window.console.log(" to-SERVER <<< turn on loading spinner");
          showSpinnerById('spinIconFor3D');
//          document.getElementById('spinIconFor3D').style.display = "block";
          return;
        }
        if(event.data.value == "ready") {
window.console.log(" to-SERVER <<< 3d viewer is ready");
          return;
        }
        if(event.data.value == "done with base trace loading") {
window.console.log(" to-SERVER <<< done with base trace loading");
          presetPlot3d_second();
          return;
        }
        window.console.log(" to-SERVER <<< what the heck ..",event.data.value);
      } else if (typeof event.data == 'object' && event.data.call=='from3DViewer camera') {
window.console.log(" to-SERVER <<< camera start");
          if (pendingShare3D !== null &&
              event.source === document.getElementById("view3DIfram").contentWindow) {
            completeShare3Dview(event.data.value);
          }
      } else if (typeof event.data == 'object' && event.data.call=='from3DViewer camera done') {
window.console.log(" to-SERVER <<< camera done");
          let tmp=event.data.value;
//        presetPlot3d_second();
      } else {
          window.console.log(" SERVER <<< what the heck 2 ..",event.data);
    }
 })
}, false);

function showPlot3dWarning() {
  if(!skip_warning) {
    skip_warning=true;
    let elt=document.getElementById("view3DWarnbtn");
    elt.click();
  }
}

// just need to reset the quake view
function close3Dview() {
// can not figure out how to clean this modal just in case it is up
  $('#modal3D').modal('hide');
  resetQuake3Dview();
}

// should be able to track the initial state and then return to it
function refresh3Dview() {
  cancelShare3Dview();
  resetLegend3Dview();
  resetRepr3Dview();
  resetQuake3Dview();
  resetBounds3Dview();
  resetExpand3Dview();
  resetShore3Dview();
  resetTrace3Dview();

  var params=get_PARAMS();

  if(params.length > 1000) {
    $('#view3DIfram').attr('src',"cfm_3d.html?2Long");
    } else {
      $('#view3DIfram').attr('src',"cfm_3d.html?"+params);
  }
}

// move current popup modal to a new tab
function move3Dview() {
  var yourDOCTYPE = "<!DOCTYPE html>"; // your doctype declaration
  var copyPreview = window.open('about:blank', 'CFM Plot3D', "resizable=yes,scrollbars=yes,status=yes");
  var newCopy = copyPreview.document;
  newCopy.open();
  // remove copy and new tab buttons
  document.getElementById("view3DClosebtn").style.display="none";
  document.getElementById("view3DMovebtn").style.display="none";
  var newInner=document.documentElement.innerHTML;
  newCopy.write(yourDOCTYPE+"<html>"+ newInner+ "</html>");
  newCopy.close();
  document.getElementById("view3DSharebtn").style.display="block";
  document.getElementById("view3DClosebtn").style.display="block";
  document.getElementById("view3DMovebtn").style.display="block";
  document.getElementById("view3DClosebtn").click();
}

var track_trace=true; // 1 is on 0 is off
function toggleTrace3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Tracebtn").click();
  let elt=document.getElementById("view3DToggleTracebtn");
  
  track_trace = !track_trace;
  if(track_trace) {
    elt.innerHTML="Hide Trace";
    } else {
      elt.innerHTML="Show Trace";
  }
}

function resetTrace3Dview() {
  let elt=document.getElementById("view3DToggleTracebtn");
  var track_trace=true;
  elt.innerHTML="Hide Trace";
}


var track_shore=true; // 1 is on 0 is off
function toggleShore3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Shorebtn").click();
  let elt=document.getElementById("view3DToggleShorebtn");
  
  track_shore = !track_shore;
  if(track_shore) {
    elt.innerHTML="Hide Coastline";
    } else {
      elt.innerHTML="Show Coastline";
  }
}

function resetShore3Dview() {
  let elt=document.getElementById("view3DToggleShorebtn");
  var track_shore=true; // 1 is on 0 is off
  elt.innerHTML="Hide Coastline";
}

var track_legend=true; // 1 is on 0 is off
function toggleLegend3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Legendbtn").click();
  let elt=document.getElementById("view3DToggleLegendbtn");
  
  track_legend = !track_legend;
  if(track_legend) {
    elt.innerHTML="Hide Legend";
    } else {
      elt.innerHTML="Show Legend";
  }
}

function resetLegend3Dview() {
  let elt=document.getElementById("view3DToggleLegendbtn");
  var track_legend=true; // 1 is on 0 is off
  elt.innerHTML="Hide Legend";
}

function toggleNorth3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Northbtn").click();
}

var track_seismicity=0; // 0 is none, 1 is hauksson
//publicAPI.toggle
function toggleQuake3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Quakebtn").click();
  let elt=document.getElementById("view3DToggleQuakebtn");

  switch( track_seismicity ) {
    case 1:
      elt.innerHTML="Relocated Seismicity Off";
      track_seismicity = 0;
      break;
    case 0:
      elt.innerHTML="Relocated Seismicity On";
      track_seismicity = 1;
      break;
  }
}
function resetQuake3Dview() {
  track_seismicity=0;
  let elt=document.getElementById("view3DToggleQuakebtn");
  elt.innerHTML="Relocated Seismicity Off";
}

function setQuake3Dview(val) {
  document.getElementById("view3DIfram").contentDocument.getElementById("SetQuakebtn").value=val;
  document.getElementById("view3DIfram").contentDocument.getElementById("SetQuakebtn").click();
  track_seismicity=val;
  let elt=document.getElementById("view3DToggleQuakebtn");
  window.console.log("setQuake3Dview to ",val);
  switch( track_seismicity ) {
    case 0:
      elt.innerHTML="Relocated Seismicity Off";
      break;
    case 1:
      elt.innerHTML="Relocated Seismicity On";
      break;
  }
}

var track_recenteq=1; // 0 is none, 1 is on
//publicAPI.toggle
function toggleRecentEQ3Dview() {
  if(recent_quake_count == 0)  // do nothing
    return;
  document.getElementById("view3DIfram").contentDocument.getElementById("RecentEQbtn").click();
  let elt=document.getElementById("view3DToggleRecentEQbtn");

  switch( track_recenteq ) {
    case 1:
      elt.innerHTML="Show Recent EQ";
      track_recenteq = 0;
      break;
    case 0:
      elt.innerHTML="Hide Recent EQ";
      track_recenteq = 1;
      break;
  }
}
function resetRecentEQ3Dview() {
  track_recenteq=1;
  let elt=document.getElementById("view3DToggleRecentEQbtn");
  elt.innerHTML="Hide Recent EQ";
}

function setRecentEQ3Dview() {
  if(recent_quake_count == 0)  // do nothing
    return;
  document.getElementById("view3DIfram").contentDocument.getElementById("SetRecentEQbtn").click();
  track_recenteq=val;
  let elt=document.getElementById("view3DToggleRecentEQbtn");
  switch( track_recenteq ) {
    case 0:
      elt.innerHTML="Show Recent EQ";
      break;
    case 1:
      elt.innerHTML="Hide Recent EQ";
      break;
  }
}

var track_representation=0; // 1 is wireframe 0 is surface 2 is surface + edge
//publicAPI.toggle
function toggleRepr3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Reprbtn").click();
  let elt=document.getElementById("view3DToggleReprbtn");
  
  track_representation = ( track_representation + 1 ) % 3;
  switch( track_representation ) {
    case 0:
      elt.innerHTML="Show Wireframe";
      break;
    case 1:
      elt.innerHTML="Show Wireframe & Surface";
      break;
    case 2:
      elt.innerHTML="Show Surface";
      break;
  }
}

function resetRepr3Dview() {
  track_representation=0;
  let elt=document.getElementById("view3DToggleReprbtn");
  elt.innerHTML="Show Wireframe";
}

var track_bounds=0; // 0 is final 1 is local 2 is none
//publicAPI.toggle
function toggleBounds3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Boundsbtn").click();
  let elt=document.getElementById("view3DToggleBoundsbtn");

  track_bounds = ( track_bounds + 1 ) % 3;
  switch( track_bounds ) {
    case 0:
      elt.innerHTML="Show Bounds";
      break;
    case 1:
      elt.innerHTML="Show All Bounds";
      break;
    case 2:
      elt.innerHTML="Hide Bounds";
      break;
  }
}

function resetBounds3Dview() {
  track_bounds=0;
  let elt=document.getElementById("view3DToggleBoundsbtn");
  elt.innerHTML="Show Bounds";
}

// footer is about 58px
function setIframHeight(id) {
  let top = document.documentElement.clientHeight;
  var f_h=58;
  var height=top -(f_h*3);
  document.getElementById(id).height = height;
}

var track_full=false; // 1 is on 0 is off
var save_height=0;
var save_width=0;
function toggleExpand3Dview() {
  let elt=document.getElementById("view3DExpandbtn");
  
  track_full = !track_full;
  if(track_full) {
    let h = document.documentElement.clientHeight;
    elt.innerHTML="Expand";
    $('#modal3DDialog').removeClass('modal-full-dialog');
    $('#modal3DContent').removeClass('modal-full-content');
    save_height=document.getElementById("view3DIfram").height;
    save_width=document.getElementById("view3DIfram").width;
    let nh= Math.floor(save_height/2);
    let nw= Math.floor(nh * 3/2);
    document.getElementById("view3DIfram").height=nh;
    document.getElementById("view3DIfram").width=nw;
    } else {
      elt.innerHTML="Shrink";
      $('#modal3DDialog').addClass('modal-full-dialog');
      $('#modal3DContent').addClass('modal-full-content');
      var c=document.getElementById("modal3DContent");
      var f=document.getElementById("modal3DFooter");
      document.getElementById("view3DIfram").height = save_height;
      document.getElementById("view3DIfram").width = save_width;
  } 
}

function resetExpand3Dview() {
  let elt=document.getElementById("view3DExpandbtn");
  if(track_full == true) {
    track_full=false;
    elt.innerHTML="Shrink";
    $('#modal3DDialog').addClass('modal-full-dialog');
    $('#modal3DContent').addClass('modal-full-content');
    var c=document.getElementById("modal3DContent");
    var f=document.getElementById("modal3DFooter");
    document.getElementById("view3DIfram").height = save_height;
    document.getElementById("view3DIfram").width = save_width;
  }
}

function save3Dview() {
  document.getElementById("view3DIfram").contentDocument.getElementById("Downloadbtn").click();
  let cmd="cfm_3d.html?"+get_PARAMS();
  window.console.log("save3Dview:", cmd);
}

// pop up the notify model with a timeout
function _notify(msg) {
  let html=document.getElementById('notify-container');
  html.innerHTML=msg;
  $('#modalnotify').modal('show');
  setTimeout(function() {$('#modalnotify').modal('hide')}, 3000);
}


// https://stackoverflow.com/questions/69700991/simple-navigator-clipboard-writetext-does-not-work
// https://developer.apple.com/forums/thread/691873
function toClipBoard() {
  let html=document.getElementById('shareLink-container');
  let phtml=html.innerHTML;
  // phtml is a string <p>blah</p>
  let sz=phtml.length;
  let text=phtml.substring(3,sz-4);

//window.console.log("in toClipBoard");

  if (window.clipboardData && window.clipboardData.setData) {
    // IE: prevent textarea being shown while dialog is visible
    _notify('Link to current 3D view copied to clipboard');
    return window.clipboardData.setData("Text", text);
  } else if (navigator.clipboard &&
	             navigator.clipboard.writeText) {
    _notify('Link to current 3D view copied to clipboard');
    return navigator.clipboard.writeText(text);
  } else if (document.queryCommandSupported &&
                      document.queryCommandSupported("copy")) {
    var textarea = document.createElement("textarea");
    textarea.textContent = text;
    // Prevent scrolling to bottom of page in MS Edge
    textarea.style.position = "fixed";
    document.body.appendChild(textarea);
    textarea.select();
    try {
      // Security exception may be thrown by some browsers
      return document.execCommand("copy");
    } catch (ex) {
      _notify('Copy to Clipboard failed');
      return false;
    } finally {
      //alertify.notify('Copy to Clipboard (textarea)','success',3)
      _notify('Link to current 3D view copied to clipboard');
      document.body.removeChild(textarea);
    }
  }
}


function share3Dview() {
  if (pendingShare3D !== null) return;
  let loc = window.location;
  let path=loc.origin + location.pathname;
  let sparam=get_SHARE_PARAMS();
  if(sparam == "") {
      let html=document.getElementById('shareLink-container');
      let msg = "Exceeded the maximum of 50 faults objects for sharing<br>Please reduce the selection and try again";
      let phtml="<p><b>"+msg+"</b></p>";
      html.innerHTML=phtml;
      //alert(cmd);
      return;
  }

  let externalTS=get_external_TS();
  if(externalTS && externalTS != null) {
     sparam=sparam+externalTS;
  }
  let cmd=path+sparam;

  let frameDocument = document.getElementById("view3DIfram").contentDocument;
  let button = frameDocument && frameDocument.getElementById("Camerabtn");
  if (!button) {
    _notify('3D view is not ready. Please try again.');
    return;
  }

  // The iframe already sends a camera message. Wait for that response
  // instead of polling a global variable at 100 ms intervals.
  pendingShare3D = {
    url: cmd,
    timeout: setTimeout(function () {
      cancelShare3Dview();
      _notify('Could not retrieve the 3D view. Please try again.');
    }, 5000)
  };
  button.click();
}

function completeShare3Dview(camera) {
  let cmd = pendingShare3D.url;
  cancelShare3Dview();
  let html = document.getElementById('shareLink-container');
  let state = getCurrent3dState();
  cmd = cmd + "&state=" + state + "&camera=" + camera;
  html.innerHTML = "<p>" + cmd + "</p>";
  alert(cmd);
  toClipBoard();
}


