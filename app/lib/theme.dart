import 'package:flutter/material.dart';

/// 디자인 토큰(docs/design.md). 이 값 몇 개만 바꾸면 브랜드 색이 통째로 바뀝니다.
class AppColors {
  // 웹 globals.css 와 같은 값입니다(트윈쉽스 홈페이지 톤: 남청 · 청록 · 회청). 한쪽을 바꾸면 다른 쪽도 함께 바꿉니다.
  static const primary = Color(0xFF22D3C5); // 청록: 채운 버튼 · 선택 표시 (위 글자는 흰색이 아니라 ink)
  static const primaryDark = Color(0xFF14B8AB); // 눌림
  static const secondary = Color(0xFF087A72); // 진한 청록: 밝은 바탕 위 글자(링크 · 라벨). 청록 그대로는 밝은 바탕에서 잘 안 읽힘
  static const ink = Color(0xFF092129); // 본문 글자 · 짙은 남청
  static const muted = Color(0xFF52686F); // 보조 글자
  static const line = Color(0xFFC9DADD); // 테두리
  static const sand = Color(0xFFEEF4F5); // 페이지 바탕(밝은 회청)
  static const surface = Color(0xFFF8FBFB); // 카드 바탕
  static const night = Color(0xFF07171D); // 어두운 섹션 · 하단 탭 · 웹 쇼룸 바탕(웹뷰가 불러오는 동안 흰 화면이 번쩍이지 않게)
  static const mist = Color(0xFFEFFFFF); // 어두운 바탕 위 글자
  static const danger = Color(0xFFB4232F); // 오류 · 실패 안내 글자
  // 꼬리표 · 안내 띠 바탕 (웹의 bg-secondary/10 · bg-danger/10 을 카드 바탕에 섞은 색)
  static const primarySoft = Color(0xFFE0EEED);
  static const secondarySoft = Color(0xFFE0EEED);
  static const dangerSoft = Color(0xFFF1E5E7);
  // 배 그림이 없을 때 대체 그림의 바다색 두 가지
  static const seaLight = Color(0xFFCCEFEA);
  static const seaDeep = Color(0xFF7CC8BF);
}

class AppRadius {
  static const double card = 2; // 카드는 거의 각지게(설계 도면 같은 단정함) — 웹 --radius-card
  static const double pill = 999;
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.primary,
    brightness: Brightness.light,
  ).copyWith(
    primary: AppColors.primary,
    onPrimary: AppColors.ink, // 청록 위 글자는 짙은 남청(흰색은 잘 안 읽힘)
    secondary: AppColors.secondary,
    surface: AppColors.surface,
    onSurface: AppColors.ink,
    outline: AppColors.line,
  );
  const pill = StadiumBorder();
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.sand,
    // 글꼴은 앱에 함께 넣은 Pretendard 를 씁니다. (pubspec.yaml 의 fonts)
    fontFamily: 'Pretendard',
    // textTheme 은 따로 주지 않습니다. (기본 글자색은 위 colorScheme 의 onSurface 에서 옵니다)
    // Typography.xxx 를 넣으면 그 안의 Roboto 글꼴이 fontFamily 를 덮어써 한글 너비가 틀어집니다.
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.sand,
      foregroundColor: AppColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: const BorderSide(color: AppColors.line),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        // 누를 수 없을 때(disabled)는 회색으로: 청록 그대로면 눌러도 되는 버튼처럼 보임(예: 동의 체크 전 '동의하고 시작')
        backgroundColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.disabled)
              ? AppColors.line
              : s.contains(WidgetState.pressed)
              ? AppColors.primaryDark
              : AppColors.primary,
        ),
        foregroundColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.disabled) ? AppColors.muted : AppColors.ink,
        ),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
      ),
    ),
    // 글자 버튼은 진한 청록(기본값인 청록은 밝은 바탕에서 잘 안 읽힘)
    textButtonTheme: const TextButtonThemeData(
      style: ButtonStyle(foregroundColor: WidgetStatePropertyAll(AppColors.secondary)),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        side: const WidgetStatePropertyAll(BorderSide(color: AppColors.line)),
        foregroundColor: const WidgetStatePropertyAll(AppColors.ink),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
      ),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(side: BorderSide(color: AppColors.line)),
      backgroundColor: AppColors.surface,
      selectedColor: AppColors.primary,
      // 칩 글자 스타일에는 글꼴과 크기를 꼭 함께 적습니다.
      // 색만 적으면 칩이 기본 글꼴로 너비를 재서, 웹 실행에서 한글이 잘려 보입니다.
      labelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: AppColors.ink),
      secondaryLabelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: AppColors.ink),
      checkmarkColor: AppColors.ink,
      showCheckmark: false,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.line),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.line),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.secondary, width: 2),
      ),
    ),
    // 하단 탭 · 왼쪽 메뉴는 웹의 헤더처럼 어두운 남청 바탕. 고른 칸은 청록 알약 + 남청 아이콘
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.night,
      indicatorColor: AppColors.primary,
      iconTheme: WidgetStateProperty.resolveWith(
        (s) => IconThemeData(color: s.contains(WidgetState.selected) ? AppColors.ink : AppColors.mist.withValues(alpha: 0.7)),
      ),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontFamily: 'Pretendard',
          fontSize: 12,
          fontWeight: s.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          color: s.contains(WidgetState.selected) ? AppColors.mist : AppColors.mist.withValues(alpha: 0.7),
        ),
      ),
    ),
    navigationRailTheme: NavigationRailThemeData(
      backgroundColor: AppColors.night,
      indicatorColor: AppColors.primary,
      selectedIconTheme: const IconThemeData(color: AppColors.ink),
      unselectedIconTheme: IconThemeData(color: AppColors.mist.withValues(alpha: 0.7)),
      selectedLabelTextStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.mist),
      unselectedLabelTextStyle: TextStyle(fontFamily: 'Pretendard', fontSize: 12, color: AppColors.mist.withValues(alpha: 0.7)),
    ),
  );
}
