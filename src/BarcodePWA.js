import { useState, useEffect, useRef } from "react";
//const { useState, useEffect, useRef } = React;

//import Quagga from '@ericblade/quagga2'; // ES6
import Quagga from 'quagga'; // ES6
//const Quagga = require('quagga').default;


const BarcodePWA = () => {
    const [scanning, setScanning] = useState(false);
    const [results, setResults] = useState([]);
    const [cameras, setCameras] = useState([]);
    const [selectedCamera, setSelectedCamera] = useState('');
    const [hasPermission, setHasPermission] = useState(null);
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const scannerRef = useRef(null);

    // Detectar cámaras disponibles
    useEffect(() => {
        const getCameras = async () => {
            try {
                // Primero solicitar permisos
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                stream.getTracks().forEach(track => track.stop());

                setHasPermission(true);

                // Ahora enumerar dispositivos
                const devices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = devices.filter(device => device.kind === 'videoinput');

                setCameras(videoDevices);
                if (videoDevices.length > 0) {
                    // Preferir cámara trasera en móviles
                    const rearCamera = videoDevices.find(device =>
                        device.label.toLowerCase().includes('back') ||
                        device.label.toLowerCase().includes('rear')
                    );

                    setSelectedCamera(rearCamera ? rearCamera.deviceId : videoDevices[0].deviceId);
                }
            } catch (error) {
                console.error('Error al obtener cámaras:', error);
                setHasPermission(false);
            }
        };

        getCameras();

        // Cargar resultados guardados
        const savedResults = localStorage.getItem('barcodeResults');
        if (savedResults) {
            try {
                const parsedResults = JSON.parse(savedResults);
                // Convertir las cadenas de fecha a objetos Date
                const resultsWithDates = parsedResults.map(result => ({
                    ...result,
                    timestamp: new Date(result.timestamp)
                }));
                setResults(resultsWithDates);
            } catch (e) {
                console.error('Error al cargar resultados guardados:', e);
            }
        }

        // Event listener para beforeinstallprompt
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
        });

        // Event listeners para estado de conexión
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Guardar resultados en localStorage cuando cambien
    useEffect(() => {
        if (results.length > 0) {
            localStorage.setItem('barcodeResults', JSON.stringify(results));
        }
    }, [results]);

    // Iniciar el escaneo
    const startScanning = () => {
        if (!selectedCamera) {
            alert('No se encontró ninguna cámara');
            return;
        }

        setScanning(true);
        setResults([]);

        Quagga.init({
            inputStream: {
                name: "Live",
                type: "LiveStream",
                target: scannerRef.current,
                constraints: {
                    width: 500,
                    height: 400,
                    facingMode: "environment",
                    deviceId: selectedCamera
                },
                area: { // defines rectangle of the detection/localization area
                    top: "0%",    // top offset
                    right: "0%",  // right offset
                    left: "0%",   // left offset
                    bottom: "0%"  // bottom offset
                },
                singleChannel: false
            },
            frequency: 10,
            decoder: {
                readers: [
                    "ean_reader"
                    /*"code_128_reader",
                    "ean_reader",
                    "ean_8_reader",
                    "code_39_reader",
                    "upc_reader",
                    "upc_e_reader"*/
                ]
                ,
                debug: {
                    drawBoundingBox: false,
                    showFrequency: false,
                    drawScanline: false,
                    showPattern: false
                },
                multiple: false
            },
            locator: {
                halfSample: true,
                patchSize: "large", // x-small, small, medium, large, x-large
                debug: {
                    showCanvas: false,
                    showPatches: false,
                    showFoundPatches: false,
                    showSkeleton: false,
                    showLabels: false,
                    showPatchLabels: false,
                    showRemainingPatchLabels: false,
                    boxFromPatches: {
                        showTransformed: false,
                        showTransformedBox: false,
                        showBB: false
                    }
                }
            },
            locate: false,
            numOfWorkers: 1
        }, (err) => {
            if (err) {
                console.error("Error al inicializar Quagga:", err);
                setScanning(false);
                return;
            }

            Quagga.start();
        });

        Quagga.onDetected((data) => {
            const code = data.codeResult.code;
            const format = data.codeResult.format;

            // Evitar duplicados recientes
            /*if (!results.some(result => result.code === code)) {
                //if (!results.some(result => result.code === code && result.format === format)) {
                setResults(prev => [...prev, { code, format, timestamp: new Date() }]);
                const data = [...new Map(results.map(item => [item.code, item])).values()];
                setResults(data);

                // Vibración en dispositivos móviles
                if (navigator.vibrate) {
                    navigator.vibrate(500);
                }
            }*/
            if (!!data) {
                setResults([{
                    code: code,
                    format: format,
                    timestamp: new Date(),
                }]);
                return true;
            }

        });
    };

    // Detener el escaneo
    const stopScanning = () => {
        if (Quagga) {
            Quagga.stop();
        }
        setScanning(false);
    };

    // Limpiar resultados
    const clearResults = () => {
        setResults([]);
        localStorage.removeItem('barcodeResults');
    };

    // Cambiar cámara
    const handleCameraChange = (e) => {
        setSelectedCamera(e.target.value);
        if (scanning) {
            stopScanning();
            setTimeout(startScanning, 500);
        }
    };

    // Solicitar permisos de cámara
    const requestCameraPermission = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true });
            stream.getTracks().forEach(track => track.stop());
            setHasPermission(true);

            // Recargar cámaras
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoDevices = devices.filter(device => device.kind === 'videoinput');
            setCameras(videoDevices);
            if (videoDevices.length > 0) {
                setSelectedCamera(videoDevices[0].deviceId);
            }
        } catch (error) {
            console.error('Error al solicitar permisos:', error);
            setHasPermission(false);
        }
    };

    // Instalar la PWA
    const installPWA = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                setDeferredPrompt(null);
            }
        }
    };

    // Componente de Resultados
    const Results = ({ results, scanning }) => {

        console.log(true);
        if (!!results) {
            //console.log(results);
            const data = [...new Map(results.map(item => [item.code, item])).values()];

            return (

                <div className="results">
                    <h3>Resultados ({data.length})</h3>
                    {data.length > 0 ? (
                        data.map((result, index) => (
                            <div key={index} className="result-item">
                                <div className="result-code">{result.code}</div>
                                <div className="result-format">Formato: {result.format}</div>
                                <div className="result-time">
                                    Hora: {result.timestamp.toLocaleTimeString()}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="empty-results">
                            {scanning
                                ? "Escaneando... Apunta hacia un código de barras"
                                : "Presiona 'Iniciar Escaneo' para comenzar"
                            }
                        </div>
                    )}
                </div>

            );
        }
        else {
            console.log('no hay nada');
            return true;
        }
    };

    return (
        <div className="container">
            <header>
                <h2>Lector de Códigos</h2>
                <p className="subtitle">Para Android</p>
                {deferredPrompt && (
                    <button className="install-btn" onClick={installPWA} title="Instalar aplicación">
                        ⬇️
                    </button>
                )}
            </header>

            <div className="offline-status">
                {isOnline ? 'Conectado' : 'Modo offline'}
            </div>

            <div className="scanner-container">
                {/*<div className="instructions">
                    <h3>Instrucciones:</h3>
                    <ol>
                        <li>Apunta la cámara hacia un código de barras</li>
                        <li>Mantén el código dentro del área de escaneo</li>
                        <li>El código se detectará automáticamente</li>
                        <li>Los resultados se guardarán incluso offline</li>
                    </ol>
                </div>*/}

                {deferredPrompt && (
                    <div className="pwa-install-container">
                        <button className="pwa-install-btn" onClick={installPWA}>
                            📲 Instalar App
                        </button>
                    </div>
                )}

                {hasPermission === false && (
                    <div className="permission-message">
                        <p>Se necesitan permisos de cámara para escanear códigos</p>
                        <button onClick={requestCameraPermission} className="btn-scan">
                            Permitir Cámara
                        </button>
                    </div>
                )}

                {cameras.length > 0 && (
                    <select
                        className="camera-select"
                        value={selectedCamera}
                        onChange={handleCameraChange}
                    >
                        {cameras.map(camera => (
                            <option key={camera.deviceId} value={camera.deviceId}>
                                {camera.label.includes('back') || camera.label.includes('rear')
                                    ? 'Cámara Trasera'
                                    : camera.label.includes('front')
                                        ? 'Cámara Frontal'
                                        : camera.label || `Cámara ${camera.deviceId.substr(0, 5)}`}
                            </option>
                        ))}
                    </select>
                )}

                <div id="scanner" ref={scannerRef}>
                    {scanning && (
                        <>
                            <div className="scanner-overlay"></div>
                            <div className="scanner-line"></div>
                            <div className="scanner-corner corner-tl"></div>
                            <div className="scanner-corner corner-tr"></div>
                            <div className="scanner-corner corner-bl"></div>
                            <div className="scanner-corner corner-br"></div>
                        </>
                    )}
                </div>

                {scanning && (
                    <div className="scanner-status">Escaneando...</div>
                )}

                <div className="controls">
                    <button
                        onClick={scanning ? stopScanning : startScanning}
                        className={scanning ? "btn-stop" : "btn-scan"}
                        disabled={hasPermission === false}
                    >
                        {scanning ? (
                            <>⏹ Detener</>
                        ) : (
                            <>▶ Iniciar Escaneo</>
                        )}
                    </button>

                    <button
                        onClick={clearResults}
                        disabled={results.length === 0}
                        className="btn-clear"
                    >
                        🗑️ Limpiar
                    </button>
                </div>


                <Results
                    results={results}
                    scanning={scanning}
                />


            </div>
        </div>
    );
};


export default BarcodePWA;


//  CODE