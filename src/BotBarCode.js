import { useEffect, useState } from "react";

import ScanbotSDK from "scanbot-web-sdk/ui";

const BotBarCode = () => {
  const [scanResult, setScanResult] = useState("");

  useEffect(() => {
    const init = async () => {
      await ScanbotSDK.initialize({
        licenseKey: "",
        enginePath: "/wasm/",
      });
    };

    init();
  }, []);

  const startScanner = async () => {
    const config = new ScanbotSDK.UI.Config.BarcodeScannerScreenConfiguration();

    config.palette.sbColorPrimary = "#1E90FF";
    config.palette.sbColorSecondary = "#87CEEB";

    config.userGuidance.title.text =
      "Coloque el buscador sobre el código de barras";

    config.topBar.mode = "GRADIENT";

    config.actionBar.zoomButton.backgroundColor = "#1E90FF";

    const result = await ScanbotSDK.UI.createBarcodeScanner(config);

    if (result && result.items.length > 0) {
      setScanResult(result.items[0].barcode.text);
    }

    return result;
  };

  return (
    <div>
      <button onClick={startScanner}>Inicar Scanner</button>
      <p>
        <br></br>
      </p>
      <p>Codigo</p>
      {scanResult && <div>{scanResult}</div>}
    </div>
  );
};

export default BotBarCode;
