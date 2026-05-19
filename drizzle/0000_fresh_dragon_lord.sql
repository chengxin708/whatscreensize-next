CREATE TYPE "public"."guide_category" AS ENUM('tv', 'monitor', 'general');--> statement-breakpoint
CREATE TYPE "public"."page_type" AS ENUM('tv', 'monitor', 'guide');--> statement-breakpoint
CREATE TYPE "public"."vote_type" AS ENUM('best', 'good');--> statement-breakpoint
CREATE TABLE "arena_lineups" (
	"id" serial PRIMARY KEY NOT NULL,
	"year_month" varchar(7) NOT NULL,
	"size_inches" integer NOT NULL,
	"region" varchar(10) NOT NULL,
	"tv_product_ids" integer[] NOT NULL,
	"generated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "arena_rebuttals" (
	"id" serial PRIMARY KEY NOT NULL,
	"tv_product_id" integer NOT NULL,
	"year_month" varchar(7) NOT NULL,
	"region" varchar(10) NOT NULL,
	"distance_bucket" varchar(20) NOT NULL,
	"reasons_for" jsonb NOT NULL,
	"reasons_against" jsonb NOT NULL,
	"generated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "arena_votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" varchar(64) NOT NULL,
	"year_month" varchar(7) NOT NULL,
	"size_inches" integer NOT NULL,
	"region" varchar(10) NOT NULL,
	"distance_bucket" varchar(20) NOT NULL,
	"tv_product_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "guides" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" varchar(100) NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text NOT NULL,
	"category" "guide_category" DEFAULT 'general' NOT NULL,
	"reading_time" integer DEFAULT 5,
	"file_path" varchar(255) NOT NULL,
	"icon_name" varchar(50) DEFAULT 'document',
	"gradient_from" varchar(20) DEFAULT '#6366f1',
	"gradient_to" varchar(20) DEFAULT '#8b5cf6',
	"sort_order" integer DEFAULT 0,
	"is_published" boolean DEFAULT true,
	"published_at" timestamp DEFAULT now(),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "guides_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "monitor_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"spec_key" varchar(50) NOT NULL,
	"brand" varchar(100) NOT NULL,
	"model" varchar(255) NOT NULL,
	"panel_type" varchar(50) NOT NULL,
	"refresh_rate" varchar(20) NOT NULL,
	"price_range" varchar(50) NOT NULL,
	"features" jsonb NOT NULL,
	"tags" jsonb NOT NULL,
	"image_url" varchar(500) DEFAULT '',
	"link" varchar(500) DEFAULT '',
	"year" integer NOT NULL,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"buy_links" jsonb
);
--> statement-breakpoint
CREATE TABLE "page_analytics" (
	"id" serial PRIMARY KEY NOT NULL,
	"page_type" "page_type" NOT NULL,
	"page_identifier" varchar(100),
	"session_id" varchar(64),
	"ip_address" varchar(45),
	"user_agent" text,
	"visited_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "tv_products" (
	"id" serial PRIMARY KEY NOT NULL,
	"size_inches" integer NOT NULL,
	"brand" varchar(100) NOT NULL,
	"model" varchar(255) NOT NULL,
	"panel_type" varchar(50) NOT NULL,
	"resolution" varchar(10) NOT NULL,
	"price_range" varchar(50) NOT NULL,
	"features" jsonb NOT NULL,
	"image_url" varchar(500) DEFAULT '',
	"link" varchar(500) DEFAULT '',
	"year" integer NOT NULL,
	"sort_order" integer DEFAULT 0,
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	"buy_links" jsonb,
	"slug" varchar(100),
	"review_sources" jsonb,
	"spec_summary" jsonb,
	"active_in_regions" varchar(10)[],
	CONSTRAINT "tv_products_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tv_votes" (
	"id" serial PRIMARY KEY NOT NULL,
	"vote_type" "vote_type" NOT NULL,
	"session_id" varchar(64) NOT NULL,
	"ip_address" varchar(45),
	"voted_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" varchar(255) NOT NULL,
	"password" varchar(255) NOT NULL,
	"name" varchar(100),
	"created_at" timestamp DEFAULT now(),
	"updated_at" timestamp DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "arena_rebuttals" ADD CONSTRAINT "arena_rebuttals_tv_product_id_tv_products_id_fk" FOREIGN KEY ("tv_product_id") REFERENCES "public"."tv_products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_votes" ADD CONSTRAINT "arena_votes_tv_product_id_tv_products_id_fk" FOREIGN KEY ("tv_product_id") REFERENCES "public"."tv_products"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_lineup" ON "arena_lineups" USING btree ("year_month","size_inches","region");--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_rebut" ON "arena_rebuttals" USING btree ("tv_product_id","year_month","region","distance_bucket");--> statement-breakpoint
CREATE UNIQUE INDEX "uniq_vote_session" ON "arena_votes" USING btree ("session_id","year_month","size_inches","region");--> statement-breakpoint
CREATE INDEX "idx_arena_votes_aggregate" ON "arena_votes" USING btree ("year_month","size_inches","region","distance_bucket","tv_product_id");--> statement-breakpoint
CREATE INDEX "idx_category" ON "guides" USING btree ("category");--> statement-breakpoint
CREATE INDEX "idx_published" ON "guides" USING btree ("is_published","published_at");--> statement-breakpoint
CREATE INDEX "idx_sort" ON "guides" USING btree ("sort_order");--> statement-breakpoint
CREATE INDEX "idx_spec_sort" ON "monitor_products" USING btree ("spec_key","sort_order");--> statement-breakpoint
CREATE INDEX "idx_page_type" ON "page_analytics" USING btree ("page_type");--> statement-breakpoint
CREATE INDEX "idx_visited_at" ON "page_analytics" USING btree ("visited_at");--> statement-breakpoint
CREATE INDEX "idx_session" ON "page_analytics" USING btree ("session_id","page_type");--> statement-breakpoint
CREATE INDEX "idx_size_sort" ON "tv_products" USING btree ("size_inches","sort_order");--> statement-breakpoint
CREATE INDEX "idx_vote_type" ON "tv_votes" USING btree ("vote_type");--> statement-breakpoint
CREATE UNIQUE INDEX "unique_session_vote" ON "tv_votes" USING btree ("session_id");