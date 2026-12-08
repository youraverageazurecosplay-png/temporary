function getQueryString() {
    const expectedLength = mapIdsToMigrate.length * 2;
    const urlParams = new URLSearchParams(window.location.search);
    const uriEncodedText = urlParams.get('text');
    if (uriEncodedText == null) throw new Error('uriEncodedText is null');
    const text = decodeURIComponent(uriEncodedText);
    if (text.length != expectedLength) throw new Error('text length does not match expected length');
    return text;
}

function getReconstructedCompletionArray(queryString) {
    const completionArray = [];
    for (let i = 0; i < mapIdsToMigrate.length ; i++) {
        const encoded = queryString[i * 2] + queryString[i * 2 + 1];
        const decoded = decode(encoded);
        if (isNaN(Number(decoded))) throw new Error('getReconstructedCompletionArray isNaN: ' + encoded);
        if (decoded <= 0) continue;
        completionArray.push({
            mapId: mapIdsToMigrate[i],
            count: decoded,
            time: 9999,
        })
    }
    return completionArray;
}

function saveNewCompletions() {
}

function receiver() {
    try {
        const continueButtonDiv = document.getElementById('continue_button');
        if (continueButtonDiv == null) throw new Error('continue_button div not found');
        const queryString = getQueryString();
        console.log('queryString', queryString)
        const completionArray = getReconstructedCompletionArray(queryString);
        console.log('completionArray', completionArray);
        const didAlreadyMigrate = (localStorage.getItem("didMigrateLocalstorageFromPreviousDomain") == 'yes');
        console.log('didAlreadyMigrate', didAlreadyMigrate)
        if (!didAlreadyMigrate) {
            localStorage.setItem('completedMaps', JSON.stringify(completionArray));
            localStorage.setItem('didMigrateLocalstorageFromPreviousDomain', 'yes');
        }
        continueButtonDiv.style.display = 'block';
        continueButtonDiv.click();
    } catch(error) {
        alert('Ice dodo error occured. Please check console log and inform onionfist1500 @ gmail . com');
        throw error;
    }
}

document.addEventListener("DOMContentLoaded", receiver);
