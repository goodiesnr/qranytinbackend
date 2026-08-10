function escapeWifiField(value = "") {
    return String(value).replace(/([\\;,:"])/g, "\\$1");
}

function buildWifiPayload({ ssid, password, encryption = "WPA", hidden = false }) {
    const T = encryption === "nopass" ? "nopass" : encryption;
    const S = escapeWifiField(ssid);
    const P = encryption === "nopass" ? "" : `P:${escapeWifiField(password)};`;
    const H = hidden ? "H:true;" : "";
    return `WIFI:T:${T};S:${S};${P}${H};`;
}

module.exports = { escapeWifiField, buildWifiPayload };