import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_pages_blocks_hero_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum_pages_blocks_section_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum_pages_blocks_features_items_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum_pages_blocks_demo_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum__pages_v_blocks_hero_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum__pages_v_blocks_section_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum__pages_v_blocks_features_items_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum__pages_v_blocks_demo_demo" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum_site_film_texts_film" ADD VALUE 'wsb-wealth';
  ALTER TYPE "public"."enum__site_v_version_film_texts_film" ADD VALUE 'wsb-wealth';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_hero" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_blocks_hero_demo";
  CREATE TYPE "public"."enum_pages_blocks_hero_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "pages_blocks_hero" ALTER COLUMN "demo" SET DATA TYPE "public"."enum_pages_blocks_hero_demo" USING "demo"::"public"."enum_pages_blocks_hero_demo";
  ALTER TABLE "pages_blocks_section" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_blocks_section_demo";
  CREATE TYPE "public"."enum_pages_blocks_section_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "pages_blocks_section" ALTER COLUMN "demo" SET DATA TYPE "public"."enum_pages_blocks_section_demo" USING "demo"::"public"."enum_pages_blocks_section_demo";
  ALTER TABLE "pages_blocks_features_items" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_blocks_features_items_demo";
  CREATE TYPE "public"."enum_pages_blocks_features_items_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "pages_blocks_features_items" ALTER COLUMN "demo" SET DATA TYPE "public"."enum_pages_blocks_features_items_demo" USING "demo"::"public"."enum_pages_blocks_features_items_demo";
  ALTER TABLE "pages_blocks_demo" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum_pages_blocks_demo_demo";
  CREATE TYPE "public"."enum_pages_blocks_demo_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "pages_blocks_demo" ALTER COLUMN "demo" SET DATA TYPE "public"."enum_pages_blocks_demo_demo" USING "demo"::"public"."enum_pages_blocks_demo_demo";
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum__pages_v_blocks_hero_demo";
  CREATE TYPE "public"."enum__pages_v_blocks_hero_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "_pages_v_blocks_hero" ALTER COLUMN "demo" SET DATA TYPE "public"."enum__pages_v_blocks_hero_demo" USING "demo"::"public"."enum__pages_v_blocks_hero_demo";
  ALTER TABLE "_pages_v_blocks_section" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum__pages_v_blocks_section_demo";
  CREATE TYPE "public"."enum__pages_v_blocks_section_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "_pages_v_blocks_section" ALTER COLUMN "demo" SET DATA TYPE "public"."enum__pages_v_blocks_section_demo" USING "demo"::"public"."enum__pages_v_blocks_section_demo";
  ALTER TABLE "_pages_v_blocks_features_items" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum__pages_v_blocks_features_items_demo";
  CREATE TYPE "public"."enum__pages_v_blocks_features_items_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "_pages_v_blocks_features_items" ALTER COLUMN "demo" SET DATA TYPE "public"."enum__pages_v_blocks_features_items_demo" USING "demo"::"public"."enum__pages_v_blocks_features_items_demo";
  ALTER TABLE "_pages_v_blocks_demo" ALTER COLUMN "demo" SET DATA TYPE text;
  DROP TYPE "public"."enum__pages_v_blocks_demo_demo";
  CREATE TYPE "public"."enum__pages_v_blocks_demo_demo" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "_pages_v_blocks_demo" ALTER COLUMN "demo" SET DATA TYPE "public"."enum__pages_v_blocks_demo_demo" USING "demo"::"public"."enum__pages_v_blocks_demo_demo";
  ALTER TABLE "site_film_texts" ALTER COLUMN "film" SET DATA TYPE text;
  DROP TYPE "public"."enum_site_film_texts_film";
  CREATE TYPE "public"."enum_site_film_texts_film" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "site_film_texts" ALTER COLUMN "film" SET DATA TYPE "public"."enum_site_film_texts_film" USING "film"::"public"."enum_site_film_texts_film";
  ALTER TABLE "_site_v_version_film_texts" ALTER COLUMN "film" SET DATA TYPE text;
  DROP TYPE "public"."enum__site_v_version_film_texts_film";
  CREATE TYPE "public"."enum__site_v_version_film_texts_film" AS ENUM('wsb-funding', 'nexcan-inventory', 'nexcan-screening', 'nexcan-photos', 'recipe2video-checks', 'hostile-review', 'accounting-agent');
  ALTER TABLE "_site_v_version_film_texts" ALTER COLUMN "film" SET DATA TYPE "public"."enum__site_v_version_film_texts_film" USING "film"::"public"."enum__site_v_version_film_texts_film";`)
}
