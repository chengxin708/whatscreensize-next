ALTER TABLE "arena_rebuttals" DROP CONSTRAINT "arena_rebuttals_tv_product_id_tv_products_id_fk";
--> statement-breakpoint
ALTER TABLE "arena_votes" DROP CONSTRAINT "arena_votes_tv_product_id_tv_products_id_fk";
--> statement-breakpoint
ALTER TABLE "arena_rebuttals" ADD CONSTRAINT "arena_rebuttals_tv_product_id_tv_products_id_fk" FOREIGN KEY ("tv_product_id") REFERENCES "public"."tv_products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_votes" ADD CONSTRAINT "arena_votes_tv_product_id_tv_products_id_fk" FOREIGN KEY ("tv_product_id") REFERENCES "public"."tv_products"("id") ON DELETE restrict ON UPDATE no action;