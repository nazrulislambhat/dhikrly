'use client';

import { useEffect, useRef, useState } from 'react';
import AppShell from '@/components/AppShell';
import { Mark } from '@/components/ui/Mark';
import { load, SETTINGS_KEY } from '@/lib/storage';
import {
  COMMON_ADDITIVES,
  analyzeIngredients,
  analyzeProductByBarcode,
  ProductNotFoundError,
  lookupAdditive,
  type AdditiveInfo,
  type AnalyzedProduct,
} from '@/lib/halalData';

function verdictText(status: 'halal' | 'mushbooh' | 'haram'): { label: string; cls: string } {
  if (status === 'halal') return { label: 'Usually plant / Halal', cls: 'text-tint' };
  if (status === 'haram') return { label: 'Prohibited / Insect or Harām', cls: 'text-danger' };
  return { label: 'Ask the maker', cls: 'text-ink' };
}

export default function HalalScannerPage() {
  const [dark, setDark] = useState<boolean>(
    () => load<{ dark: boolean }>(SETTINGS_KEY, { dark: false }).dark,
  );
  const [barcodeInput, setBarcodeInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedProduct, setAnalyzedProduct] = useState<AnalyzedProduct | null>(null);
  const [selectedAdditive, setSelectedAdditive] = useState<AdditiveInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  // Barcode nobody knows, or a product without an ingredient list: ask for the list.
  const [askIngredients, setAskIngredients] = useState<{ barcode: string; name?: string } | null>(null);
  const [ingredientsDraft, setIngredientsDraft] = useState('');

  const [isScanning, setIsScanning] = useState(false);
  const [cameraLoading, setCameraLoading] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isScanningRef = useRef(false);
  const scanLoopRef = useRef<number | null>(null);
  const readerRef = useRef<{
    reset: () => void;
    decodeFromStream: (
      stream: MediaStream,
      video: HTMLVideoElement,
      cb: (result: { getText: () => string } | null) => void,
    ) => unknown;
  } | null>(null);
  const lookupInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.setAttribute('data-theme', dark ? 'night' : 'glaze');
  }, [dark]);

  useEffect(() => {
    return () => {
      isScanningRef.current = false;
      if (scanLoopRef.current) cancelAnimationFrame(scanLoopRef.current);
      if (readerRef.current) {
        try {
          readerRef.current.reset();
        } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const stopCameraScanner = () => {
    isScanningRef.current = false;
    if (scanLoopRef.current) {
      cancelAnimationFrame(scanLoopRef.current);
      scanLoopRef.current = null;
    }
    if (readerRef.current) {
      try {
        readerRef.current.reset();
      } catch {}
      readerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
    setCameraLoading(false);
    setVideoPlaying(false);
  };

  const handleAnalyzeBarcode = async (codeToScan?: string) => {
    const code = (codeToScan ?? barcodeInput).trim();
    if (!code) {
      setErrorMsg('Enter a barcode number or scan using the camera.');
      return;
    }
    setErrorMsg('');
    setAskIngredients(null);
    setAnalyzing(true);
    setAnalyzedProduct(null);
    try {
      const product = await analyzeProductByBarcode(code);
      setAnalyzedProduct(product);
      if (product.noIngredients) setAskIngredients({ barcode: product.barcode, name: product.name });
    } catch (err) {
      if (err instanceof ProductNotFoundError) {
        setAskIngredients({ barcode: err.barcode });
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Product lookup failed.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleCheckIngredients = () => {
    const text = ingredientsDraft.trim();
    if (text.length < 3) return;
    const prev = analyzedProduct;
    setAnalyzedProduct(
      analyzeIngredients({
        barcode: askIngredients?.barcode ?? prev?.barcode,
        name: askIngredients?.name ?? prev?.name ?? 'Your ingredient list',
        brand: prev?.brand,
        imageUrl: prev?.imageUrl,
        ingredientsText: text,
        source: 'typed',
      }),
    );
    setAskIngredients(null);
  };

  const startBarcodeDetection = async (video: HTMLVideoElement, stream: MediaStream) => {
    if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
      try {
        const DetectorCtor = (window as unknown as {
          BarcodeDetector: new (opts: { formats: string[] }) => {
            detect: (src: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
          };
        }).BarcodeDetector;
        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
        });

        const detectFrame = async () => {
          if (!isScanningRef.current || !videoRef.current) return;
          const v = videoRef.current;
          if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0) {
            try {
              const barcodes = await detector.detect(v);
              const detected = barcodes[0]?.rawValue;
              if (detected && isScanningRef.current) {
                stopCameraScanner();
                setBarcodeInput(detected);
                handleAnalyzeBarcode(detected);
                return;
              }
            } catch {}
          }
          if (isScanningRef.current) scanLoopRef.current = requestAnimationFrame(detectFrame);
        };
        scanLoopRef.current = requestAnimationFrame(detectFrame);
        return;
      } catch {}
    }

    try {
      const { BrowserMultiFormatReader } = await import('@zxing/library');
      if (!isScanningRef.current) return;
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader as unknown as {
        reset: () => void;
        decodeFromStream: (
          stream: MediaStream,
          video: HTMLVideoElement,
          cb: (result: { getText: () => string } | null) => void,
        ) => unknown;
      };
      reader.decodeFromStream(stream, video, (result) => {
        const detected = result?.getText();
        if (detected && isScanningRef.current) {
          stopCameraScanner();
          setBarcodeInput(detected);
          handleAnalyzeBarcode(detected);
        }
      });
    } catch {}
  };

  const attachStreamToVideo = async (video: HTMLVideoElement, stream: MediaStream) => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', 'true');
    video.setAttribute('autoplay', 'true');
    video.setAttribute('muted', 'true');
    if (video.srcObject !== stream) video.srcObject = stream;

    const tryPlay = async () => {
      try {
        await video.play();
        setVideoPlaying(true);
        setCameraLoading(false);
        startBarcodeDetection(video, stream);
      } catch {
        setCameraLoading(false);
      }
    };

    video.onloadedmetadata = () => tryPlay();
    video.onplaying = () => {
      setVideoPlaying(true);
      setCameraLoading(false);
    };
    await tryPlay();
  };

  const startCameraScanner = async (preferredFacing: 'environment' | 'user' = facingMode) => {
    setErrorMsg('');
    setCameraLoading(true);
    setVideoPlaying(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraLoading(false);
      setErrorMsg('Camera access is not supported here. Enter a barcode or E-number instead.');
      return;
    }

    stopCameraScanner();
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: preferredFacing ? { ideal: preferredFacing } : 'environment' },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      isScanningRef.current = true;
      setIsScanning(true);
      const video = videoRef.current;
      if (!video) {
        throw new Error('Camera video element is unavailable.');
      }
      await attachStreamToVideo(video, stream);
    } catch {
      setCameraLoading(false);
      setIsScanning(false);
      isScanningRef.current = false;
      setErrorMsg('Could not access camera. Allow camera access or type a barcode below.');
    }
  };

  const handleBarcodeImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setAnalyzing(true);
    let detectedCode = '';

    try {
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        const DetectorCtor = (window as unknown as {
          BarcodeDetector: new (opts: { formats: string[] }) => {
            detect: (src: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
          };
        }).BarcodeDetector;
        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'qr_code'],
        });
        const bitmap = await createImageBitmap(file);
        const found = await detector.detect(bitmap);
        detectedCode = found[0]?.rawValue ?? '';
      }
    } catch {}

    if (!detectedCode) {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/library');
        const reader = new BrowserMultiFormatReader();
        const url = URL.createObjectURL(file);
        try {
          const res = await reader.decodeFromImageUrl(url);
          detectedCode = res?.getText() ?? '';
        } finally {
          URL.revokeObjectURL(url);
        }
      } catch {}
    }

    setAnalyzing(false);
    event.target.value = '';
    if (detectedCode) {
      setBarcodeInput(detectedCode);
      await handleAnalyzeBarcode(detectedCode);
    } else {
      setErrorMsg('No barcode recognized in that photo. Type the barcode numbers below.');
    }
  };

  const additiveMatches = searchQuery.trim()
    ? Object.values(COMMON_ADDITIVES).filter((a) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          a.code.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      })
    : Object.values(COMMON_ADDITIVES).slice(0, 6);

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <AppShell active="halal" dark={dark} onToggleDark={() => setDark((v) => !v)}>
        <main className="z-content-wrap py-4 sm:py-6 space-y-5">
          <header>
            <h1 className="text-[24px] md:text-[30px] font-bold leading-[1.15] tracking-[-0.02em] text-ink">
              Halal scanner
            </h1>
            <p className="mt-0.5 text-[13.5px] text-ink-2">
              Scan a barcode or search an E-number
            </p>
          </header>

          {/* 2-column scanner & results layout matching Mockup 18-halal */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Dark camera viewport */}
            <section
              aria-label="Barcode camera scanner"
              className="tint-panel lg:col-span-6 relative rounded-[22px] overflow-hidden min-h-[380px] p-5 flex flex-col justify-between"
            >
              {/* Always mounted so the stream has an element to attach to when the camera starts. */}
              <video
                ref={videoRef}
                muted
                playsInline
                autoPlay
                className={`absolute inset-0 h-full w-full object-cover ${
                  videoPlaying ? 'opacity-80' : 'opacity-0'
                }`}
              />

              <div className="relative z-10 text-[13px] font-medium text-on-tint/90">
                {cameraLoading
                  ? 'Starting camera…'
                  : isScanning
                    ? 'Hold the barcode inside the frame'
                    : 'Point at the barcode'}
              </div>

              {/* Saffron viewfinder */}
              <div className="relative z-10 mx-auto my-6 w-full max-w-[300px] h-[165px] rounded-[18px] border-2 border-tint flex items-center justify-center">
                <div className="w-[84%] h-[2px] bg-tint" />
              </div>

              {/* Bottom buttons */}
              <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
                {isScanning ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const next = facingMode === 'environment' ? 'user' : 'environment';
                        setFacingMode(next);
                        startCameraScanner(next);
                      }}
                      className="rounded-full bg-on-tint/15 px-4 py-2 text-[13px] font-semibold text-on-tint hover:bg-on-tint/25 cursor-pointer"
                    >
                      Flip camera
                    </button>
                    <button
                      type="button"
                      onClick={stopCameraScanner}
                      className="rounded-full bg-danger px-4 py-2 text-[13px] font-bold text-on-tint cursor-pointer"
                    >
                      Stop camera
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => startCameraScanner('environment')}
                    className="rounded-full bg-on-tint/15 px-4 py-2 text-[13px] font-semibold text-on-tint hover:bg-on-tint/25 cursor-pointer"
                  >
                    Start camera
                  </button>
                )}

                <label
                  htmlFor="barcode-file-upload"
                  className="rounded-full bg-on-tint/15 px-4 py-2 text-[13px] font-semibold text-on-tint hover:bg-on-tint/25 cursor-pointer"
                >
                  Upload photo
                </label>
                <input
                  id="barcode-file-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleBarcodeImageUpload}
                  className="sr-only"
                />

                <button
                  type="button"
                  onClick={() => lookupInputRef.current?.focus()}
                  className="s-btn s-btn--primary px-4 py-2 text-[13px]"
                >
                  Type an E-number
                </button>
              </div>
            </section>

            {/* Right: Scan Result & Caution */}
            <aside className="lg:col-span-6 space-y-4">
              {errorMsg && (
                <div className="rounded-[16px] bg-danger-soft border border-danger/35 px-4 py-3 text-[13px] font-medium text-danger">
                  {errorMsg}
                </div>
              )}

              {askIngredients && (
                <section className="z-tile p-5 space-y-3" aria-labelledby="ask-ingredients">
                  <div>
                    {askIngredients.barcode && (
                      <span className="text-[12px] text-ink-3">Barcode {askIngredients.barcode}</span>
                    )}
                    <h2 id="ask-ingredients" className="font-sans text-[20px] font-bold text-ink mt-0.5">
                      {!askIngredients.barcode
                        ? 'Check an ingredient list'
                        : askIngredients.name
                          ? 'No ingredient list on record'
                          : 'Not in the product databases yet'}
                    </h2>
                    <p className="text-[13px] text-ink-2 mt-1">
                      {!askIngredients.barcode
                        ? ''
                        : askIngredients.name
                          ? `We know ${askIngredients.name}, but not what is in it. `
                          : 'Open Food Facts and UPCitemdb don’t have this barcode. '}
                      Type or paste the ingredients from the pack and we’ll check every additive.
                    </p>
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCheckIngredients();
                    }}
                    className="space-y-2.5"
                  >
                    <label htmlFor="ingredients-text" className="sr-only">Ingredient list</label>
                    <textarea
                      id="ingredients-text"
                      value={ingredientsDraft}
                      onChange={(e) => setIngredientsDraft(e.target.value)}
                      rows={4}
                      placeholder="Sugar, wheat flour, palm oil, emulsifier (E471), colour (E120)…"
                      className="w-full rounded-[12px] border border-line bg-bg px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-tint"
                    />
                    <button type="submit" disabled={ingredientsDraft.trim().length < 3} className="s-btn s-btn--primary px-5">
                      Check ingredients
                    </button>
                  </form>
                </section>
              )}

              {analyzedProduct ? (
                <section className="z-tile p-5 space-y-4">
                  <div>
                    <span className="text-[12px] text-ink-3">
                      {analyzedProduct.source === 'typed'
                        ? analyzedProduct.barcode ? `Your list, barcode ${analyzedProduct.barcode}` : 'Your ingredient list'
                        : `Barcode ${analyzedProduct.barcode}${analyzedProduct.source === 'openfoodfacts' ? ', from Open Food Facts' : analyzedProduct.source === 'upcitemdb' ? ', from UPCitemdb' : ''}`}
                    </span>
                    <h2 className="font-sans text-[22px] font-bold text-ink mt-0.5">
                      {analyzedProduct.name}
                    </h2>
                    {analyzedProduct.brand && (
                      <p className="text-[12px] text-ink-2">{analyzedProduct.brand}</p>
                    )}
                  </div>

                  <div className="rounded-[16px] bg-tint-soft border border-tint/40 p-3.5 flex items-start gap-3">
                    <Mark state="brand" size={20} className="shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[14px] font-bold text-ink">
                        {analyzedProduct.noIngredients
                          ? 'Ingredients needed'
                          : analyzedProduct.overallStatus === 'halal'
                          ? 'No flagged harām additives'
                          : analyzedProduct.overallStatus === 'haram'
                            ? 'Prohibited ingredient detected'
                            : 'Check the source'}
                      </div>
                      <p className="text-[12px] text-ink-2 mt-0.5">
                        {analyzedProduct.flaggedAdditives.length > 0
                          ? `${analyzedProduct.flaggedAdditives.length} flagged additive(s) found.`
                          : analyzedProduct.statusSummary}
                      </p>
                    </div>
                  </div>

                  {analyzedProduct.flaggedAdditives.length > 0 && (
                    <div className="divide-y divide-line">
                      {analyzedProduct.flaggedAdditives.map((add) => {
                        const v = verdictText(add.status);
                        return (
                          <div key={add.code} className="z-row py-2.5">
                            <span className="text-[14px] text-ink">
                              {add.code} {add.name}
                            </span>
                            <span className={`text-[13px] font-bold ${v.cls}`}>{v.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {analyzedProduct.ingredientsText && (
                    <p className="text-[12px] text-ink-2 leading-relaxed pt-2 border-t border-line">
                      <strong className="text-ink">Ingredients:</strong> {analyzedProduct.ingredientsText}
                    </p>
                  )}
                </section>
              ) : (
                <section className="z-tile p-5 space-y-4">
                  <div>
                    <span className="text-[12px] text-ink-3">Sample guide</span>
                    <h2 className="font-sans text-[22px] font-bold text-ink mt-0.5">
                      How ingredient checks read
                    </h2>
                  </div>

                  <div className="rounded-[16px] bg-tint-soft border border-tint/40 p-3.5 flex items-start gap-3">
                    <Mark state="brand" size={20} className="shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[14px] font-bold text-ink">Check the source</div>
                      <p className="text-[12px] text-ink-2 mt-0.5">
                        Each additive shows plain-word status alongside colour.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-line">
                    <div className="z-row py-2.5">
                      <span className="text-[14px] text-ink">E322 Lecithin</span>
                      <span className="text-[13px] font-bold text-tint">Usually plant</span>
                    </div>
                    <div className="z-row py-2.5">
                      <span className="text-[14px] text-ink">E471 Mono- and diglycerides</span>
                      <span className="text-[13px] font-bold text-ink">Ask the maker</span>
                    </div>
                    <div className="z-row py-2.5">
                      <span className="text-[14px] text-ink">E120 Carmine</span>
                      <span className="text-[13px] font-bold text-danger">Insect-based</span>
                    </div>
                  </div>
                </section>
              )}

              <div className="z-tile p-4 text-[13px] text-ink-2 leading-relaxed">
                Results come from public ingredient data. A certified halal logo on the pack is more reliable.
              </div>
            </aside>
          </div>

          {/* Barcode Input + E-number Dictionary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <section className="lg:col-span-5 z-tile p-5 space-y-3">
              <h2 className="font-sans text-[18px] font-bold text-ink">Look up a barcode</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAnalyzeBarcode();
                }}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Enter 8–13 digit EAN or UPC barcode…"
                  className="flex-1 rounded-[12px] border border-line bg-fill px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-tint"
                />
                <button
                  type="submit"
                  disabled={analyzing}
                  className="s-btn s-btn--primary px-5 py-2.5 text-[13px] shrink-0"
                >
                  {analyzing ? 'Checking…' : 'Check product'}
                </button>
              </form>
              <button
                type="button"
                onClick={() => {
                  setAnalyzedProduct(null);
                  setErrorMsg('');
                  setAskIngredients({ barcode: '' });
                }}
                className="s-quiet text-[14px]"
              >
                No barcode? Check an ingredient list
              </button>
            </section>

            <section className="lg:col-span-7 z-tile p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-sans text-[18px] font-bold text-ink">E-number directory</h2>
                <input
                  ref={lookupInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    const direct = lookupAdditive(e.target.value);
                    if (direct) setSelectedAdditive(direct);
                  }}
                  placeholder="Search E120, E471, gelatin…"
                  aria-label="Search E-number or additive"
                  className="w-full sm:w-[240px] rounded-full border border-line bg-fill px-3.5 py-1.5 text-[13px] text-ink outline-none focus:border-tint"
                />
              </div>

              <div className="divide-y divide-line">
                {additiveMatches.map((add) => {
                  const v = verdictText(add.status);
                  const open = selectedAdditive?.code === add.code;
                  return (
                    <div key={add.code} className="py-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedAdditive(open ? null : add)}
                        className="z-row w-full text-left cursor-pointer"
                      >
                        <span className="text-[14px] font-medium text-ink">
                          {add.code} {add.name}
                        </span>
                        <span className={`text-[13px] font-bold ${v.cls}`}>{v.label}</span>
                      </button>
                      {open && (
                        <p className="mt-1.5 text-[12px] text-ink-2 leading-relaxed">
                          Source: {add.source}. {add.reason}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </main>
      </AppShell>
    </div>
  );
}
