#ifdef STUDIO_PULSE_LED
  // vStudioId is baked per LED in the asset pipeline (UV0), so every LED keeps
  // its own rate and phase: reads as real disk / network activity.
  float studioRate = mix(0.7, 2.6, vStudioId);
  float studioBlink = step(0.28, fract(uStudioTime * studioRate + vStudioId * 5.0));
  totalEmissiveRadiance *= mix(0.22, 1.0, studioBlink);
#endif

#if defined(STUDIO_CV_SHEEN) && defined(USE_MAP)
  // The printed CV catches the light: a soft diagonal sheen crosses the page
  float studioSheenFront = fract(uStudioTime * 0.07) * 1.8 - 0.4;
  float studioSheen = 1.0 - smoothstep(0.0, 0.14, abs(vMapUv.x * 0.6 + vMapUv.y * 0.4 - studioSheenFront));
  totalEmissiveRadiance += vec3(1.0, 0.96, 0.9) * studioSheen * 0.07;
#endif

#ifdef STUDIO_PULSE_BEACON
  // Slow breathing plus the lofi loudness (0 when muted or silent)
  totalEmissiveRadiance *= 0.72 + 0.28 * sin(uStudioTime * 1.7) + uStudioAudio * 1.5;
#endif

// Copper rim on the construction front, fading out as the reveal completes
float studioRim = 0.0;
if (uStudioReveal < 1.0) {
  studioRim = (1.0 - smoothstep(0.0, 0.06, -studioEdge)) * (1.0 - smoothstep(0.9, 1.0, uStudioReveal));
}

// Hover scan: a thin band travelling up the hovered model
float studioScan = 0.0;
if (uStudioScan > 0.0) {
  float studioScanFront = fract(uStudioTime * 0.42) * 3.2 - 0.3;
  studioScan = (1.0 - smoothstep(0.0, 0.035, abs(vStudioWorld.y - studioScanFront))) * uStudioScan;
}

totalEmissiveRadiance += uStudioAccent * (studioRim * 1.6 + studioScan * 0.85);
