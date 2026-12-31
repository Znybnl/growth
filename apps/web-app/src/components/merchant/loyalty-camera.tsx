"use client";

import { Camera, Check, ScanLine } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { IScannerControls } from "@zxing/browser";

type Failure = { title: string; help: string };
type Session = { stream?: MediaStream; controls?: IScannerControls };
type CameraPolicy = { allowsFeature(name: string): boolean };
const blockedByPolicy = {
  title: "L’accès à la caméra est bloqué sur cette page Okado.",
  help: "Rechargez la caisse Fidélité. Si le problème persiste, utilisez votre lecteur de codes-barres.",
};

function permissionHelp() {
  const agent = navigator.userAgent;
  if (/Android.*Chrome\//i.test(agent)) {
    return "Dans Chrome, ouvrez les informations du site à gauche de l’adresse, puis Autorisations → Caméra → Autoriser. Si nécessaire, dans les paramètres Android, ouvrez Applications → Chrome → Autorisations → Appareil photo.";
  }
  if (/iPhone|iPad|iPod/i.test(agent)) {
    return "Dans Safari, ouvrez le menu de la page, puis Réglages du site web → Appareil photo. Si nécessaire, vérifiez Réglages → Apps → Safari → Appareil photo et choisissez Demander ou Autoriser.";
  }
  return "Vérifiez l’autorisation Caméra dans les paramètres du site et, si nécessaire, dans les réglages de confidentialité de votre appareil.";
}

function cameraFailure(error: unknown, previousPermission?: PermissionState): Failure {
  const name = error instanceof Error ? error.name : "";
  switch (name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        title: previousPermission === "denied"
          ? "L’accès à l’appareil photo est bloqué."
          : previousPermission === "prompt"
            ? "L’autorisation de la caméra n’a pas été accordée."
            : previousPermission === "granted"
              ? "La caméra reste indisponible malgré l’autorisation du site."
              : "Le navigateur n’a pas pu autoriser la caméra.",
        help: permissionHelp(),
      };
    case "NotReadableError":
    case "AbortError":
    case "TrackStartError":
      return { title: "La caméra ne peut pas démarrer. Elle est peut-être déjà utilisée.", help: "Fermez les autres applications ou onglets qui utilisent l’appareil photo, puis réessayez." };
    case "NotFoundError":
    case "DevicesNotFoundError":
      return { title: "Aucune caméra disponible.", help: "Branchez une caméra ou utilisez votre lecteur de codes-barres." };
    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return { title: "Les réglages de la caméra sont incompatibles.", help: "Essayez une autre caméra ou utilisez votre lecteur de codes-barres." };
    case "SecurityError":
      return { title: "Le navigateur ou l’appareil empêche l’accès à la caméra.", help: "Ouvrez la caisse dans Chrome ou Safari à jour, ou utilisez votre lecteur de codes-barres." };
    default:
      return { title: "Impossible de démarrer la caméra.", help: "Réessayez ou utilisez votre lecteur de codes-barres." };
  }
}

export function LoyaltyCamera({ disabled, buttonClass, secondaryClass, onRead, onUseReader }: {
  disabled: boolean;
  buttonClass: string;
  secondaryClass: string;
  onRead(value: string): boolean;
  onUseReader(): void;
}) {
  const [phase, setPhase] = useState<"idle" | "starting" | "scanning" | "detected">("idle");
  const [failure, setFailure] = useState<Failure | null>(null);
  const [invalid, setInvalid] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionRef = useRef<Session | null>(null);

  const release = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    session?.controls?.stop();
    session?.stream?.getTracks().forEach(track => track.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    function onPageHide() { release(); setPhase("idle"); setInvalid(false); }
    window.addEventListener("pagehide", onPageHide);
    return () => { window.removeEventListener("pagehide", onPageHide); release(); };
  }, [release]);

  function close() {
    release();
    setPhase("idle");
    setInvalid(false);
  }

  async function start() {
    if (sessionRef.current || disabled || !videoRef.current) return;
    setFailure(null);
    setInvalid(false);
    const doc = document as Document & { permissionsPolicy?: CameraPolicy; featurePolicy?: CameraPolicy };
    if ((doc.permissionsPolicy ?? doc.featurePolicy)?.allowsFeature("camera") === false) {
      setFailure(blockedByPolicy);
      return;
    }
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setFailure({ title: "Ce navigateur ne permet pas le scan avec la caméra.", help: "Ouvrez la caisse dans Chrome ou Safari à jour, ou utilisez votre lecteur de codes-barres." });
      return;
    }

    const session: Session = {};
    sessionRef.current = session;
    setPhase("starting");
    const previousPermission = navigator.permissions?.query({ name: "camera" as PermissionName })
      .then(result => result.state, () => undefined);
    try {
      session.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } }).catch(error => {
        if (sessionRef.current === session && ["OverconstrainedError", "ConstraintNotSatisfiedError"].includes(error?.name)) {
          return navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        }
        throw error;
      });
    } catch (error) {
      const permission = await previousPermission;
      if (sessionRef.current === session) { close(); setFailure(cameraFailure(error, permission)); }
      return;
    }

    if (sessionRef.current !== session) {
      session.stream.getTracks().forEach(track => track.stop());
      return;
    }
    const video = videoRef.current;
    try {
      const { BrowserQRCodeReader } = await import("@zxing/browser");
      if (sessionRef.current !== session || !video) return;
      video.muted = true;
      video.srcObject = session.stream;
      await video.play();
      if (sessionRef.current !== session) return;
      session.controls = new BrowserQRCodeReader().scan(video, result => {
        if (!result || sessionRef.current !== session) return;
        if (!onRead(result.getText().trim())) { setInvalid(true); return; }
        close();
        setPhase("detected");
      });
      if (sessionRef.current === session) setPhase("scanning");
      else session.controls.stop();
    } catch {
      if (sessionRef.current === session) {
        close();
        setFailure({ title: "Le lecteur de QR codes n’a pas pu démarrer.", help: "Réessayez pour recharger le lecteur, ou utilisez votre lecteur de codes-barres." });
      }
    }
  }

  const cameraOpen = phase === "starting" || phase === "scanning";
  return <>
    <div className="mt-5 max-w-lg" hidden={!cameraOpen}>
      <div className="relative overflow-hidden rounded-xl bg-carbon" data-replay-private>
        <video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline aria-label="Aperçu de la caméra" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden="true">
          <div className="aspect-square h-4/5 rounded-xl border-2 border-white shadow-[0_0_0_100vmax_#0005]" />
        </div>
      </div>
      <p className="mt-2 text-sm text-ash" role="status">{phase === "starting" ? "Démarrage de la caméra…" : "Placez le QR code de la carte dans le cadre."}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={secondaryClass} onClick={close}>Fermer la caméra</button>
        <button type="button" className={secondaryClass} onClick={() => { close(); onUseReader(); }}>Utiliser un lecteur de codes-barres</button>
      </div>
    </div>
    {!cameraOpen && <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" className={buttonClass} onClick={() => void start()} disabled={disabled}>
        <Camera className="size-4" aria-hidden="true" />{failure ? "Réessayer" : "Activer la caméra"}
      </button>
      <button type="button" className={secondaryClass} onClick={onUseReader}>
        <ScanLine className="size-4" aria-hidden="true" />Utiliser un lecteur de codes-barres
      </button>
    </div>}
    {phase === "detected" && <p className="mt-3 flex items-center gap-2 text-sm font-semibold text-emerald-800" role="status">
      <Check className="size-4" aria-hidden="true" /> QR code détecté.
    </p>}
    {failure && <div role="alert" className="mt-4 rounded-xl border border-fog bg-soft-white p-3 text-sm leading-6">
      <p className="font-semibold text-carbon">{failure.title}</p>
      <p className="text-ash">{failure.help}</p>
      {failure === blockedByPolicy && <button type="button" className={`${secondaryClass} mt-2`} onClick={() => window.location.reload()}>Recharger la caisse</button>}
    </div>}
    {invalid && <p role="alert" className="mt-3 text-sm text-coral-alert">Ce QR code ne correspond pas à une carte de fidélité Okado. Placez le QR code personnel du client dans le cadre.</p>}
  </>;
}
