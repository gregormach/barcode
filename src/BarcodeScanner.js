import React, { useState, useEffect, useRef } from "react";

import Quagga from 'quagga'; // ES6
//const Quagga = require('quagga').default;


// Componente de Header
        const Header = () => {
            return (
                <header>
                    <h1>Lector de Códigos de Barras</h1>
                    <p className="subtitle">Escanea códigos de barras con la cámara de tu dispositivo</p>
                </header>
            );
        };

        // Componente de Instrucciones
        const Instructions = () => {
            return (
                <div className="instructions">
                    <h3>Instrucciones:</h3>
                    <ol>
                        <li>Asegúrate de tener una cámara web conectada y funcionando</li>
                        <li>Haz clic en "Iniciar Escaneo"</li>
                        <li>Apunta la cámara hacia un código de barras</li>
                        <li>Los resultados aparecerán automáticamente</li>
                    </ol>
                </div>
            );
        };

        // Componente de Selector de Cámara
        const CameraSelector = ({ cameras, selectedCamera, onCameraChange }) => {

            if (cameras.length <= 1) return null;

            return (
                <select
                    className="camera-select"
                    value={selectedCamera}
                    onChange={onCameraChange}
                >
                    {cameras.map(camera => (
                        <option key={camera.deviceId} value={camera.deviceId}>
                            {camera.label || `Cámara ${camera.deviceId.substr(0, 5)}`}
                        </option>
                    ))}
                </select>
            );
        };

        // Componente del Visualizador del Escáner
        const ScannerView = ({ scanning }) => {
            console.log(scanning)
            return (
                <div id="scanner">
                    {scanning && (
                        <>
                            <div className="scanner-overlay"></div>
                            <div className="scanner-line"></div>
                        </>
                    )}
                </div>
            );
        };

        // Componente de Controles
        const Controls = ({ scanning, hasResults, onToggleScan, onClearResults }) => {
            return (
                <div className="controls">
                    <button
                        onClick={onToggleScan}
                        style={{background: scanning ? '#ff4757' : '#4a6bff'}}
                    >
                        {scanning ? (
                            <>⏹ Detener Escaneo</>
                        ) : (
                            <>▶ Iniciar Escaneo</>
                        )}
                    </button>

                    <button
                        onClick={onClearResults}
                        disabled={!hasResults}
                    >
                        🗑️ Limpiar Resultados
                    </button>
                </div>
            );
        };

        // Componente de Resultados
        const Results = ({ results, scanning }) => {
            console.log(results)

            const resultado = [...new Map(results.map(item => [item.code, item])).values()];

            return (
                <div className="results">
                    <h2>Resultados del Escaneo</h2>
                    {resultado.length > 0 ? (
                        resultado.map((result, index) => (
                            <div key={index} className="result-item">
                                <div className="result-code">{result.code}</div>
                                <div className="result-format">Formato: {result.format}</div>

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
        };

        // Componente principal del Escáner
        const BarcodeScanner = () => {
            const [scanning, setScanning] = useState(false);
            const [results, setResults] = useState([]);
            const [cameras, setCameras] = useState([]);
            const [selectedCamera, setSelectedCamera] = useState('');
            const scannerRef = useRef(null);

            // Detectar cámaras disponibles
            useEffect(() => {
                const getCameras = async () => {
                    try {
                        console.log(navigator.mediaDevices);
                        // Request access to the user's camera
                        navigator.mediaDevices.getUserMedia({ video: true })
                            .then((stream) => {
                                // Set the video element's source to the camera stream
                                const video = document.getElementById('scanner');
                                video.srcObject = stream;
                            })
                            .catch((error) => {
                                console.error("Error accessing the camera: ", error);
                            });

                    } catch (error) {
                        console.error('Error al obtener cámaras:', error);
                    }
                };

                getCameras();

                getCamerasActivar();

            }, []);

            const getCamerasDesactivar = async () => {
                    try {
                        navigator.mediaDevices.getUserMedia({ video: null })
                            .then((stream) => {
                                // Set the video element's source to the camera stream
                                const video = document.getElementById('scanner');
                                video.srcObject = stream;
                            })
                            .catch((error) => {
                                console.error("Error accessing the camera: ", error);
                            });
                    } catch (error) {
                        console.error('Error al obtener cámaras:', error);
                    }
                };

            const getCamerasActivar = async () => {
                    try {
                        const devices = await navigator.mediaDevices.enumerateDevices();
                        console.log(devices);
                        const videoDevices = devices.filter(device => device.kind === 'videoinput');
                        console.log(videoDevices);
                        console.log(videoDevices[0].deviceId);
                        setCameras(videoDevices);
                        if (videoDevices.length > 0) {
                            setSelectedCamera(videoDevices[0].deviceId);
                        }
                    } catch (error) {
                        console.error('Error al obtener cámaras:', error);
                    }
                };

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
                        target: document.querySelector('#scanner'),
                        constraints: {
                            width: 640,
                            height: 480,
                            facingMode: "environment",
                            deviceId: selectedCamera
                        }
                    },
                    decoder: {
                        readers: [
                            "ean_8_reader",
                            "code_39_reader"
                            /*"ean_reader",
                            "code_128_reader",*/
                            /*"code_39_vin_reader",
                            "codabar_reader",
                            "upc_reader",
                            "upc_e_reader",
                            "i2of5_reader",
                            "2of5_reader",
                            "code_93_reader"*/
                        ]
                    }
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
                    if (!results.some(result => result.code === code && result.format === format)) {
                        setResults(prev => [...prev, { code, format }]);
                    }
                    // , timestamp: new Date()


                    console.log(results);

                    /*if (results.includes(code) || results.includes(format)) {
                      } else {
                        setResults(prev => [...prev, { code, format, timestamp: new Date() }]);
                      }*/

                    // Evitar duplicados recientes
                    /*if (!results.some(result => result.code === code)) {
                        setResults(prev => [...prev, { code, format, timestamp: new Date() }]);
                    }*/

                });
            };

            // Detener el escaneo
            const stopScanning = () => {
                if (Quagga) {
                    Quagga.stop();
                }
                setScanning(false);
                //getCamerasDesactivar();
            };

            // Manejar cambio de estado de escaneo
            const handleToggleScan = () => {
                if (scanning) {
                    stopScanning();
                } else {
                    startScanning();
                }
            };

            // Limpiar resultados
            const handleClearResults = () => {
                setResults([]);
            };

            // Cambiar cámara
            const handleCameraChange = (e) => {
                setSelectedCamera(e.target.value);
                if (scanning) {
                    stopScanning();
                    setTimeout(startScanning, 500);
                }
            };

            return (
                <div className="container">
                    <Header />

                    <div className="scanner-container">
                        <Instructions />

                        <CameraSelector
                            cameras={cameras}
                            selectedCamera={selectedCamera}
                            onCameraChange={handleCameraChange}
                        />

                        <ScannerView
                            scanning={scanning}
                            ref={scannerRef}
                        />

                        <Controls
                            scanning={scanning}
                            hasResults={results.length > 0}
                            onToggleScan={handleToggleScan}
                            onClearResults={handleClearResults}
                        />

                        <Results
                            results={results}
                            scanning={scanning}
                        />
                    </div>
                </div>
            );
        };

        export default BarcodeScanner;