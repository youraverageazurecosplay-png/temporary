function getSenderString() {
    const localCompletedMaps = localStorage.getItem('completedMaps');
    const localCompletedMapsArray = (localCompletedMaps != null) ? JSON.parse(localCompletedMaps) : [];
    console.log("localCompletedMapsArray", localCompletedMapsArray);
    if (typeof localCompletedMapsArray != 'object') throw new Error('localCompletedMapsArray is not type object.');
    if (!Array.isArray(localCompletedMapsArray)) throw new Error('localCompletedMapsArray is not type array.');
    let text = '';
    for (const mapId of mapIdsToMigrate) {
        const item = localCompletedMapsArray.find(_item => _item.mapId == mapId);
        const count = (item != null) ? item.count : 0;
        text += encode(count);
    }
    if (text.length != mapIdsToMigrate.length * 2) throw new Error('text length does not match expected length');
    return text;
}

function sender() {
    try {
        const continueButtonDiv = document.getElementById('continue_button');
        if (continueButtonDiv == null) throw new Error('continue_button div not found');
        const senderString = getSenderString();
        console.log('senderString', senderString);
        const domainPath = (window.location.hostname == 'localhost') ? 'http://localhost:3000' : 'https://icedodo.io'
        const parentPath = '/migrate-localstorage/receiver?text=';
        const finalHref = domainPath + parentPath + encodeURIComponent(senderString);
        console.log('finalHref', finalHref.length, finalHref);

        continueButtonDiv.setAttribute('href', finalHref);
        continueButtonDiv.style.display = 'block';
        continueButtonDiv.click();
    } catch(error) {
        alert('Ice dodo error occured. Please check console log and inform onionfist1500 @ gmail . com');
        throw error;
    }
}

document.addEventListener("DOMContentLoaded", sender);
