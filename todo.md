# Project TODO

## Phase 1: デザイン・初期設定
- [x] design.md 作成
- [x] todo.md 作成
- [x] アプリロゴ生成・設定
- [x] テーマカラー更新（ブルー系）
- [x] app.config.ts アプリ名更新

## Phase 2: DBスキーマ・バックエンドAPI
- [x] drizzle/schema.ts にテーブル追加（tasks, members, assignments）
- [x] DB マイグレーション実行
- [x] server/db.ts にクエリヘルパー追加
- [x] server/routers.ts にtRPCルート追加（tasks, members, assignments）

## Phase 3: 認証・ナビゲーション
- [x] icon-symbol.tsx にアイコン追加
- [x] app/(tabs)/_layout.tsx タブ構成更新（4タブ）
- [x] app/_layout.tsx 認証ガード追加
- [x] ログイン画面実装 (app/login.tsx)

## Phase 4: ユーザー管理・タスク管理
- [x] タスク管理画面実装 (app/(tabs)/tasks.tsx)
- [x] タスク作成/編集モーダル実装
- [x] ユーザー管理画面実装 (app/(tabs)/users.tsx)
- [x] プロフィール画面実装 (app/(tabs)/profile.tsx)

## Phase 5: カレンダー・割り振り機能
- [x] カレンダーライブラリインストール
- [x] カレンダー画面実装 (app/(tabs)/index.tsx)
- [x] 割り振り設定画面実装 (app/assign.tsx)
- [x] 自動割り振りロジック実装
- [x] シャッフル機能実装
- [x] 割り振り詳細シート実装

## Phase 6: UI仕上げ
- [x] ローディング状態・エラー状態の実装
- [x] 空状態（Empty State）の実装
- [x] ハプティクスフィードバック追加
- [x] チェックポイント保存
