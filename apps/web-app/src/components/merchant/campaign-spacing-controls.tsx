"use client";

import {
  CAMPAIGN_SPACING_MAX_PX,
  CAMPAIGN_SPACING_MIN_PX,
  clampCampaignSpacingPx,
} from "@/lib/campaign-defaults";
import { GameType, LogoMode } from "@/lib/types";
import { CampaignAdjustmentControl } from "@/components/merchant/campaign-adjustment-control";

type CampaignSpacingControlsProps = {
  gameType: GameType;
  logoMode?: LogoMode;
  hasScratchSubtitle?: boolean;
  logoSpacingPx: number;
  blockSpacingPx: number;
  subtitleSpacingPx: number;
  onLogoSpacingChange: (value: number) => void;
  onBlockSpacingChange: (value: number) => void;
  onSubtitleSpacingChange: (value: number) => void;
};

export function CampaignSpacingControls({
  gameType,
  logoMode,
  hasScratchSubtitle = false,
  logoSpacingPx,
  blockSpacingPx,
  subtitleSpacingPx,
  onLogoSpacingChange,
  onBlockSpacingChange,
  onSubtitleSpacingChange,
}: CampaignSpacingControlsProps) {
  const showLogoSpacing = logoMode !== "none";
  const showBlockSpacing = gameType === "wheel" || gameType === "scratch";
  const showSubtitleSpacing =
    gameType === "wheel" || (gameType === "scratch" && hasScratchSubtitle);

  if (!showLogoSpacing && !showBlockSpacing) return null;

  const subtitleLabel = gameType === "wheel" ? "Espacement entre le texte principal et le sous-titre" : "Espacement entre le titre et le sous-titre du ticket";
  const subtitleSpacingControl = showSubtitleSpacing ? <CampaignAdjustmentControl id="campaign-subtitle-spacing" label={subtitleLabel} help="Ajustez l’espace en pixels entre le titre et le sous-titre." value={clampCampaignSpacingPx(subtitleSpacingPx)} min={CAMPAIGN_SPACING_MIN_PX} max={CAMPAIGN_SPACING_MAX_PX} defaultValue={20} unit="px" onChange={onSubtitleSpacingChange} /> : null;

  const blockLabel = gameType === "wheel" ? "Espacement entre le texte et la roue" : "Espacement entre le texte et la zone à gratter";
  const blockSpacingControl = showBlockSpacing ? <CampaignAdjustmentControl id="campaign-block-spacing" label={blockLabel} help="Ajustez l’espace en pixels avant la mécanique du jeu." value={clampCampaignSpacingPx(blockSpacingPx)} min={CAMPAIGN_SPACING_MIN_PX} max={CAMPAIGN_SPACING_MAX_PX} defaultValue={20} unit="px" onChange={onBlockSpacingChange} /> : null;

  return (
    <div className="space-y-5">
      {showLogoSpacing ? (
        <CampaignAdjustmentControl id="campaign-logo-spacing" label="Espacement sous le logo" help="Ajustez l’espace en pixels sous le logo." value={clampCampaignSpacingPx(logoSpacingPx)} min={CAMPAIGN_SPACING_MIN_PX} max={CAMPAIGN_SPACING_MAX_PX} defaultValue={20} unit="px" onChange={onLogoSpacingChange} />
      ) : null}

      {gameType === "scratch" ? <>{subtitleSpacingControl}{blockSpacingControl}</> : <>{blockSpacingControl}{subtitleSpacingControl}</>}
    </div>
  );
}
