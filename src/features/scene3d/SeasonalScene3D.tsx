import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import {
  WebView,
  WebViewMessageEvent,
  WebViewProps,
} from 'react-native-webview';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import Animated, {
  Extrapolation,
  SharedValue,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useIsFocused } from '@react-navigation/native';
import { useAppTheme } from '../../hooks/useAppTheme';
import { Illustration3D } from '../../components/Illustration3D';
import { typography } from '../../theme/typography';
import { buildChristmasSceneHtml } from './buildSceneHtml';
import { buildTetSceneHtml } from './buildTetSceneHtml';
import { buildValentineSceneHtml } from './buildValentineSceneHtml';
import { buildHalloweenSceneHtml } from './buildHalloweenSceneHtml';
import { buildAutumnSceneHtml } from './buildAutumnSceneHtml';
import { buildSpringSceneHtml } from './buildSpringSceneHtml';
import { buildWinterSceneHtml } from './buildWinterSceneHtml';
import {
  buildUnifiedSceneHostHtml,
  extractSceneScript,
} from './buildUnifiedSceneHostHtml';

export type Scene3DType =
  | 'christmas'
  | 'lunar-new-year'
  | 'valentine'
  | 'halloween'
  | 'spring'
  | 'autumn'
  | 'winter';

const NativeWebView = WebView as unknown as React.ComponentType<
  WebViewProps & { ref?: React.Ref<WebView> }
>;

export interface SeasonalScene3DRef {
  addBauble: (hexColor: string) => void;
  addGift: () => void;
  tapStar: () => void;
  gust: () => void;
  celebrate: (message?: string) => void;
  replayEntrance: () => void;
  setScrollY: (y: number) => void;
  pickAt: (normX: number, normY: number) => void;
  startWaterWake: (normX: number, normY: number) => void;
  moveWaterWake: (normX: number, normY: number) => void;
  endWaterWake: () => void;
  orbitStart: () => void;
  orbitMove: (deltaNormX: number) => void;
  orbitEnd: () => void;
}

interface SeasonalScene3DProps {
  sceneType?: Scene3DType;
  height: number;
  scrollY: SharedValue<number>;
  fullScreenScroll?: boolean;
  enabled: boolean;
  animationsEnabled: boolean;
  snowEnabled: boolean;
  quality: 0 | 1 | 2;
  autoQuality?: boolean;
  wishes: string[];
  onInteract?: (target: 'tree' | 'star' | 'man' | 'gift') => void;
}

const SKY_STARS = [
  { x: 10, y: 7, r: 1.1, o: 0.48 },
  { x: 24, y: 5, r: 0.9, o: 0.36 },
  { x: 38, y: 11, r: 1.3, o: 0.6 },
  { x: 52, y: 6, r: 1.0, o: 0.42 },
  { x: 67, y: 9, r: 1.4, o: 0.56 },
  { x: 82, y: 7, r: 1.0, o: 0.38 },
  { x: 91, y: 13, r: 1.2, o: 0.5 },
  { x: 16, y: 17, r: 0.9, o: 0.34 },
  { x: 74, y: 16, r: 1.1, o: 0.42 },
  { x: 30, y: 20, r: 0.8, o: 0.32 },
  { x: 60, y: 15, r: 1.0, o: 0.38 },
  { x: 86, y: 22, r: 0.9, o: 0.36 },
];

function hexToNumber(hex: string): number {
  const clean = hex.replace('#', '');
  const parsed = parseInt(clean, 16);
  return Number.isFinite(parsed) ? parsed : 0xddbb77;
}

export const SeasonalScene3D = forwardRef<
  SeasonalScene3DRef,
  SeasonalScene3DProps
>(
  (
    {
      sceneType = 'christmas',
      height,
      scrollY,
      fullScreenScroll = false,
      enabled,
      animationsEnabled,
      snowEnabled,
      quality,
      autoQuality = false,
      wishes,
      onInteract,
    },
    ref,
  ) => {
    const { colors, isDark } = useAppTheme();
    const isFocused = useIsFocused();
    const webRef = useRef<WebView>(null);
    const [hostReady, setHostReady] = useState(false);
    const [webReady, setWebReady] = useState(false);
    const [webglFailed, setWebglFailed] = useState(false);
    const webglRetryCount = useRef(0);
    const retryingSceneRef = useRef<Scene3DType | null>(null);
    const [wishText, setWishText] = useState<string | null>(null);
    const [appActive, setAppActive] = useState(true);
    const [scrolledOff, setScrolledOff] = useState(false);
    const wishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const initialSceneTypeRef = useRef<Scene3DType>(sceneType);
    const mountedSceneRef = useRef<Scene3DType>(sceneType);
    const appliedSceneSettingsRef = useRef({
      isDark,
      animationsEnabled,
      snowEnabled,
      quality,
      autoQuality,
      wishes: JSON.stringify(wishes),
      paused: false,
    });

    const sendScrollYToScene = (y: number) => {
      if (!webRef.current || !webReady) {
        return;
      }
      webRef.current.injectJavaScript(
        `(function(){if(window.__LG3D&&window.__LG3D.setScrollY){window.__LG3D.setScrollY(${Math.round(y)});}})();true;`,
      );
    };

    // Pause WebGL render loop automatically when the 3D hero is scrolled out of view
    // (disabled in fullScreenScroll mode so the 3D scene stays alive as the scrolling background).
    useAnimatedReaction(
      () => (!fullScreenScroll ? scrollY.value > height * 1.08 : false),
      (isOff, prev) => {
        if (isOff !== prev) {
          runOnJS(setScrolledOff)(isOff);
        }
      },
      [height, fullScreenScroll],
    );

    // Forward vertical scroll smoothly to the 3D scene when in full-screen transparent scroll mode
    useAnimatedReaction(
      () => (fullScreenScroll ? Math.round(scrollY.value / 4) * 4 : -1),
      (bucket, prev) => {
        if (bucket >= 0 && bucket !== prev) {
          runOnJS(sendScrollYToScene)(bucket);
        }
      },
      [fullScreenScroll, webReady],
    );

    const wishOpacity = useSharedValue(0);
    const wishTranslate = useSharedValue(8);
    const sceneOpacity = useSharedValue(0);

    const sceneReadyStyle = useAnimatedStyle(() => ({
      opacity: sceneOpacity.value,
    }));

    useEffect(() => {
      sceneOpacity.value = withTiming(webReady ? 1 : 0, {
        duration: webReady ? 420 : 120,
      });
    }, [sceneOpacity, webReady]);

    const buildScriptForScene = (target: Scene3DType): string => {
      const standalone =
        target === 'winter'
          ? buildWinterSceneHtml({
              isDark,
              anim: animationsEnabled,
              snow: snowEnabled,
              quality,
              autoQuality,
              fullScreen: fullScreenScroll,
              wishes,
            })
          : target === 'spring'
          ? buildSpringSceneHtml({
              isDark,
              anim: animationsEnabled,
              leaves: snowEnabled,
              quality,
              autoQuality,
              fullScreen: fullScreenScroll,
              wishes,
            })
          : target === 'autumn'
            ? buildAutumnSceneHtml({
                isDark,
                anim: animationsEnabled,
                leaves: snowEnabled,
                quality,
                fullScreen: fullScreenScroll,
                wishes,
              })
          : target === 'halloween'
            ? buildHalloweenSceneHtml({
                isDark,
                anim: animationsEnabled,
                fogAndBats: snowEnabled,
                quality,
                wishes,
              })
            : target === 'valentine'
              ? buildValentineSceneHtml({
                  isDark,
                  anim: animationsEnabled,
                  petals: snowEnabled,
                  quality,
                  wishes,
                })
              : target === 'lunar-new-year'
                ? buildTetSceneHtml({
                    isDark,
                    anim: animationsEnabled,
                    petals: snowEnabled,
                    quality,
                    wishes,
                  })
                : buildChristmasSceneHtml({
                    isDark,
                    anim: animationsEnabled,
                    snow: snowEnabled,
                    quality,
                    wishes,
                  });
      return extractSceneScript(standalone);
    };

    // Build persistent WebView HTML ONCE — THREE_MIN_JS (600 KB) is parsed only on initial boot!
    const hostHtml = useMemo(
      () => buildUnifiedSceneHostHtml(sceneType, buildScriptForScene(sceneType)),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [],
    );

    // Hot-swap only the scene script inside the warm WebView when switching themes (instant, no opacity blur)
    useEffect(() => {
      if (!hostReady || !webRef.current) {
        return;
      }
      if (mountedSceneRef.current === sceneType) {
        return;
      }
      if (retryingSceneRef.current === sceneType) {
        retryingSceneRef.current = null;
      } else {
        webglRetryCount.current = 0;
      }
      mountedSceneRef.current = sceneType;
      appliedSceneSettingsRef.current = {
        isDark,
        animationsEnabled,
        snowEnabled,
        quality,
        autoQuality,
        wishes: JSON.stringify(wishes),
        paused: false,
      };
      setWebReady(false);
      setWishText(null);
      const script = buildScriptForScene(sceneType);
      webRef.current.injectJavaScript(
        `(function(){if(window.__HOST){window.__HOST.setFullMask(${fullScreenScroll ? 'true' : 'false'});window.__HOST.mount(${JSON.stringify(script)},${JSON.stringify(sceneType)});}})();true;`,
      );
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sceneType, hostReady]);

    // Sync full-screen mask & camera framing whenever transparentScrollBg toggles
    useEffect(() => {
      if (!hostReady || !webRef.current) {
        return;
      }
      webRef.current.injectJavaScript(
        `(function(){if(window.__HOST&&window.__HOST.setFullMask){window.__HOST.setFullMask(${fullScreenScroll ? 'true' : 'false'});}if(window.__LG3D&&window.__LG3D.setFullScreen){window.__LG3D.setFullScreen(${fullScreenScroll ? 'true' : 'false'});}})();true;`,
      );
    }, [fullScreenScroll, hostReady, webReady]);

    // Reset host tracking if WebView unmounts (e.g. user toggles 3D off & back on)
    useEffect(() => {
      if (!enabled) {
        setWebglFailed(false);
        webglRetryCount.current = 0;
        retryingSceneRef.current = null;
      }
      if (!enabled || webglFailed) {
        setHostReady(false);
        setWebReady(false);
        mountedSceneRef.current = initialSceneTypeRef.current;
      }
    }, [enabled, webglFailed]);

    const inject = (code: string) => {
      if (!webRef.current || !webReady) {
        return;
      }
      webRef.current.injectJavaScript(
        `(function(){if(window.__LG3D){${code}}})();true;`,
      );
    };

    useEffect(() => {
      const sub = AppState.addEventListener('change', next => {
        setAppActive(next === 'active');
      });
      return () => sub.remove();
    }, []);

    useEffect(() => {
      if (!webReady || appliedSceneSettingsRef.current.isDark === isDark) {
        return;
      }
      appliedSceneSettingsRef.current.isDark = isDark;
      inject(`window.__LG3D.setTheme(${isDark ? 'true' : 'false'});`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isDark, webReady]);

    useEffect(() => {
      if (
        !webReady ||
        appliedSceneSettingsRef.current.animationsEnabled === animationsEnabled
      ) {
        return;
      }
      appliedSceneSettingsRef.current.animationsEnabled = animationsEnabled;
      inject(`window.__LG3D.setAnim(${animationsEnabled ? 'true' : 'false'});`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [animationsEnabled, webReady]);

    useEffect(() => {
      if (
        !webReady ||
        appliedSceneSettingsRef.current.snowEnabled === snowEnabled
      ) {
        return;
      }
      appliedSceneSettingsRef.current.snowEnabled = snowEnabled;
      inject(`window.__LG3D.setSnow(${snowEnabled ? 'true' : 'false'});`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [snowEnabled, webReady]);

    useEffect(() => {
      if (
        !webReady ||
        (appliedSceneSettingsRef.current.quality === quality &&
          appliedSceneSettingsRef.current.autoQuality === autoQuality)
      ) {
        return;
      }
      appliedSceneSettingsRef.current.quality = quality;
      appliedSceneSettingsRef.current.autoQuality = autoQuality;
      inject(
        `window.__LG3D.setQuality(${quality},${autoQuality ? 'true' : 'false'});`,
      );
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoQuality, quality, webReady]);

    useEffect(() => {
      const paused = !isFocused || !appActive || !enabled || scrolledOff;
      if (!webReady || appliedSceneSettingsRef.current.paused === paused) {
        return;
      }
      appliedSceneSettingsRef.current.paused = paused;
      inject(`window.__LG3D.setPaused(${paused ? 'true' : 'false'});`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isFocused, appActive, enabled, scrolledOff, webReady]);

    useEffect(() => {
      const serializedWishes = JSON.stringify(wishes);
      if (
        !webReady ||
        appliedSceneSettingsRef.current.wishes === serializedWishes
      ) {
        return;
      }
      appliedSceneSettingsRef.current.wishes = serializedWishes;
      inject(`window.__LG3D.setWishes(${JSON.stringify(wishes)});`);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [wishes, webReady]);

    const showWish = (text: string, duration = 0) => {
      if (wishTimer.current) {
        clearTimeout(wishTimer.current);
        wishTimer.current = null;
      }
      setWishText(text);
      wishOpacity.value = withTiming(1, { duration: 400 });
      wishTranslate.value = withTiming(0, { duration: 400 });
      if (duration > 0) {
        wishTimer.current = setTimeout(() => {
          wishOpacity.value = withTiming(0, { duration: 340 });
          wishTranslate.value = withTiming(8, { duration: 340 });
        }, duration);
      }
    };

    const hideWish = () => {
      if (wishTimer.current) {
        clearTimeout(wishTimer.current);
        wishTimer.current = null;
      }
      wishOpacity.value = withTiming(0, { duration: 340 });
      wishTranslate.value = withTiming(8, { duration: 340 });
    };

    useImperativeHandle(ref, () => ({
      addBauble: (hexColor: string) => {
        inject(`window.__LG3D.addBauble(${hexToNumber(hexColor)});`);
      },
      addGift: () => {
        inject('window.__LG3D.addGift();');
      },
      tapStar: () => {
        inject('window.__LG3D.tapStar();');
      },
      gust: () => {
        inject('window.__LG3D.gust && window.__LG3D.gust();');
      },
      celebrate: (message?: string) => {
        inject(
          `window.__LG3D.celebrate(${message ? JSON.stringify(message) : '""'});`,
        );
      },
      replayEntrance: () => {
        inject('window.__LG3D.replayEntrance();');
      },
      setScrollY: (y: number) => {
        inject(`window.__LG3D.setScrollY(${Math.round(y)});`);
      },
      pickAt: (normX: number, normY: number) => {
        inject(
          `window.__LG3D.pickAt(${normX.toFixed(4)},${normY.toFixed(4)});`,
        );
      },
      startWaterWake: (normX: number, normY: number) => {
        inject(
          `window.__LG3D.startWaterWake(${normX.toFixed(4)},${normY.toFixed(4)});`,
        );
      },
      moveWaterWake: (normX: number, normY: number) => {
        inject(
          `window.__LG3D.moveWaterWake(${normX.toFixed(4)},${normY.toFixed(4)});`,
        );
      },
      endWaterWake: () => {
        inject('window.__LG3D.endWaterWake();');
      },
      orbitStart: () => {
        inject('window.__LG3D.orbitStart();');
      },
      orbitMove: (deltaNormX: number) => {
        inject(`window.__LG3D.orbitMove(${deltaNormX.toFixed(4)});`);
      },
      orbitEnd: () => {
        inject('window.__LG3D.orbitEnd();');
      },
    }));

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const payload = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          text?: string;
          duration?: number;
          reason?: string;
          scene?: string;
          stack?: string;
          target?: 'tree' | 'star' | 'man' | 'gift';
        };
        if (payload.type === 'hostReady') {
          setHostReady(true);
        } else if (payload.type === 'ready') {
          setWebReady(true);
        } else if (payload.type === 'webglError') {
          console.error(
            '[SeasonalScene3D] WebGL scene failed:',
            payload.scene,
            payload.reason,
            payload.stack,
          );
          if (webglRetryCount.current === 0 && webRef.current) {
            webglRetryCount.current = 1;
            retryingSceneRef.current = sceneType;
            setHostReady(false);
            setWebReady(false);
            setWishText(null);
            mountedSceneRef.current = initialSceneTypeRef.current;
            webRef.current.reload();
          } else {
            setWebglFailed(true);
          }
        } else if (payload.type === 'wish' && payload.text) {
          showWish(payload.text, payload.duration ?? 0);
        } else if (payload.type === 'hideWish') {
          hideWish();
        } else if (
          payload.type === 'interact' &&
          payload.target &&
          onInteract
        ) {
          onInteract(payload.target);
        }
      } catch {
        // Ignore malformed bridge messages
      }
    };

    // Wish fades out cleanly as soon as the user starts scrolling so it NEVER collides with Age 30
    const wishStyle = useAnimatedStyle(() => {
      const scrollFade = interpolate(
        scrollY.value,
        [0, 48],
        [1, 0],
        Extrapolation.CLAMP,
      );
      return {
        opacity: wishOpacity.value * scrollFade,
        transform: [{ translateY: wishTranslate.value }],
      };
    });

    // In normal mode: scrolls up with parallax (0.62x) & fades out cleanly.
    // In fullScreenScroll mode: stays fixed behind the transparent scrolling content!
    const parallaxStyle = useAnimatedStyle(() => {
      if (fullScreenScroll) {
        return {
          transform: [{ translateY: 0 }],
          opacity: 1,
        };
      }
      const y = Math.max(0, scrollY.value);
      return {
        transform: [{ translateY: -y * 0.62 }],
        opacity: interpolate(
          y,
          [height * 0.62, height * 1.12],
          [1, 0],
          Extrapolation.CLAMP,
        ),
      };
    }, [fullScreenScroll, height]);

    const showWebGL = enabled && !webglFailed;
    const isTet = sceneType === 'lunar-new-year';
    const isValentine = sceneType === 'valentine';
    const isHalloween = sceneType === 'halloween';
    const isSpring = sceneType === 'spring';
    const isAutumn = sceneType === 'autumn';
    const isWinter = sceneType === 'winter';
    const midSkyStop = isWinter
      ? isDark
        ? '#243954'
        : '#DCEBF5'
      : isSpring
      ? isDark
        ? '#27324F'
        : '#D8ECF3'
      : isAutumn
        ? isDark
          ? '#263832'
          : '#EBE3D2'
      : isHalloween
        ? isDark
          ? '#1A1130'
          : '#E8D9F4'
        : isValentine
          ? isDark
            ? '#2D1932'
            : '#F8E5DE'
          : isTet
            ? isDark
              ? '#2B0E14'
              : '#F7E3C6'
            : isDark
              ? '#0B252A'
              : '#DCE9EC';
    const sceneBlendColor = fullScreenScroll
      ? isDark
        ? colors.background
        : isWinter
          ? '#285775'
          : '#317C79'
      : colors.background;
    const sceneBlendOpacity = fullScreenScroll
      ? isDark
        ? '0.2'
        : isWinter
          ? '0.08'
          : '0.16'
      : '0.86';

    return (
      <Animated.View
        style={[styles.heroLayer, { height }, parallaxStyle]}
        pointerEvents="none"
      >
        {/* Sky & Atmospheric Backdrop for the 3D Hero Stage (Christmas & Tet, Light & Dark) */}
        <Svg
          width="100%"
          height={height}
          style={styles.fullBackground}
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient id="bgSky" cx="50%" cy="46%" rx="78%" ry="60%">
              <Stop offset="0%" stopColor={colors.sky} stopOpacity="1" />
              <Stop offset="58%" stopColor={midSkyStop} stopOpacity="1" />
              <Stop
                offset="100%"
                stopColor={colors.background}
                stopOpacity="1"
              />
            </RadialGradient>
            <RadialGradient id="treeAura" cx="48%" cy="56%" rx="44%" ry="34%">
              <Stop
                offset="0%"
                stopColor={colors.gold}
                stopOpacity={isDark ? '0.18' : '0.14'}
              />
              <Stop
                offset="52%"
                stopColor={isSpring ? '#F4A6BF' : colors.christmasRed}
                stopOpacity={isDark ? '0.08' : '0.04'}
              />
              <Stop offset="100%" stopColor={colors.background} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#bgSky)" />
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#treeAura)" />
          {isDark
            ? SKY_STARS.map((st, idx) => (
                <Circle
                  key={idx}
                  cx={`${st.x}%`}
                  cy={`${st.y * 2.1}%`}
                  r={st.r}
                  fill={
                    isTet || isValentine || isHalloween || isSpring
                      ? colors.gold
                      : colors.textPrimary
                  }
                  opacity={st.o}
                />
              ))
            : null}
        </Svg>

        {/* Live Offline 3D Three.js Hero Layer (Persistent WebView — instant theme hot-swap) */}
        {showWebGL ? (
          <Animated.View
            style={[styles.fullBackground, sceneReadyStyle]}
            pointerEvents="none"
          >
            <NativeWebView
              ref={webRef}
              originWhitelist={['*']}
              source={{ html: hostHtml }}
              style={styles.webView}
              containerStyle={styles.webView}
              scrollEnabled={false}
              nestedScrollEnabled={false}
              bounces={false}
              overScrollMode="never"
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              javaScriptEnabled
              domStorageEnabled={false}
              androidLayerType="hardware"
              onMessage={handleMessage}
            />
          </Animated.View>
        ) : (
          <View style={styles.fallbackWrap} pointerEvents="none">
            <Illustration3D
              name={
                isHalloween
                  ? 'halloween_pumpkin'
                  : isValentine
                    ? 'capsule'
                    : isTet
                      ? 'tet_envelope'
                      : isWinter
                        ? 'hourglass'
                        : 'christmas_tree'
              }
              size={160}
            />
          </View>
        )}

        {isSpring || isWinter ? (
          <Svg
            width="100%"
            height={height}
            style={styles.fullBackground}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient
                id="seasonalSceneBlend"
                x1="0%"
                y1="0%"
                x2="0%"
                y2="100%"
              >
                <Stop
                  offset="0%"
                  stopColor={colors.background}
                  stopOpacity="0"
                />
                <Stop
                  offset="60%"
                  stopColor={colors.background}
                  stopOpacity="0"
                />
                <Stop
                  offset="82%"
                  stopColor={sceneBlendColor}
                  stopOpacity={fullScreenScroll ? (isWinter ? '0.03' : '0.06') : '0.24'}
                />
                <Stop
                  offset="100%"
                  stopColor={sceneBlendColor}
                  stopOpacity={sceneBlendOpacity}
                />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="100%"
              height="100%"
              fill="url(#seasonalSceneBlend)"
            />
          </Svg>
        ) : null}

        {/* Wish caption floating softly at bottom of 3D scene */}
        {wishText ? (
          <Animated.View
            pointerEvents="none"
            style={[styles.wishWrap, wishStyle]}
          >
            <Text
              style={[
                typography.editorialWish,
                styles.wishText,
                {
                  color: colors.textPrimary,
                  textShadowColor: colors.textHalo,
                },
              ]}
            >
              {wishText}
            </Text>
          </Animated.View>
        ) : null}
      </Animated.View>
    );
  },
);

const styles = StyleSheet.create({
  heroLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  fullBackground: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  fallbackWrap: {
    position: 'absolute',
    top: 120,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  wishWrap: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 36,
    alignItems: 'center',
  },
  wishText: {
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
