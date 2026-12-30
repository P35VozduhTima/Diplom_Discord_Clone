using Microsoft.EntityFrameworkCore.Migrations;

namespace ChatlyBackend.Data;

// Вызвать CustomSql.Apply(migrationBuilder) в конце метода Up() первой миграции
public static class CustomSql
{
    public static void Apply(MigrationBuilder m)
    {
        m.Sql("""
            CREATE UNIQUE INDEX friendship_pair ON "Friendship"
              (LEAST("RequesterId", "AddresseeId"), GREATEST("RequesterId", "AddresseeId"));
            """);

        m.Sql("""
            CREATE FUNCTION check_server_owner() RETURNS trigger AS $$
            DECLARE
              sid uuid;
            BEGIN
              IF TG_TABLE_NAME = 'Server' THEN
                sid := NEW."Id";
              ELSIF TG_OP = 'DELETE' THEN
                sid := OLD."ServerId";
              ELSE
                sid := NEW."ServerId";
              END IF;

              IF EXISTS (
                SELECT 1 FROM "Server" s
                WHERE s."Id" = sid AND NOT EXISTS (
                  SELECT 1 FROM "Member" x
                  WHERE x."ServerId" = s."Id" AND x."UserId" = s."OwnerId" AND x."Role" = 'OWNER'
                )
              ) THEN
                RAISE EXCEPTION 'Server % must have its owner as OWNER member', sid;
              END IF;
              RETURN NULL;
            END;
            $$ LANGUAGE plpgsql;

            CREATE CONSTRAINT TRIGGER server_owner_check
              AFTER INSERT OR UPDATE ON "Server"
              DEFERRABLE INITIALLY DEFERRED
              FOR EACH ROW EXECUTE FUNCTION check_server_owner();

            CREATE CONSTRAINT TRIGGER member_owner_check
              AFTER INSERT OR UPDATE OR DELETE ON "Member"
              DEFERRABLE INITIALLY DEFERRED
              FOR EACH ROW EXECUTE FUNCTION check_server_owner();
            """);
    }
}