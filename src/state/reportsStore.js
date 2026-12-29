// src/state/reportsStore.js - Merkezi oyuncu şikayet/rapor deposu (global.* yerine modül tabanlı)
const MAX_REPORTS = 100;
const reports = [];

function addReport(entry) {
    if (!entry) return null;
    reports.unshift(entry);
    if (reports.length > MAX_REPORTS) reports.length = MAX_REPORTS;
    return entry;
}

function getReports() {
    return reports;
}

module.exports = {
    addReport,
    getReports
};
