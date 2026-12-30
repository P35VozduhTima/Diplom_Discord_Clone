using Microsoft.EntityFrameworkCore;
using System.ComponentModel;
using System.Data;
using System.Threading.Channels;

namespace ChatlyBackend.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<Server> Servers => Set<Server>();
    public DbSet<Member> Members => Set<Member>();
    public DbSet<Ban> Bans => Set<Ban>();
    public DbSet<Channel> Channels => Set<Channel>();
    public DbSet<Invite> Invites => Set<Invite>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Friendship> Friendships => Set<Friendship>();
    public DbSet<DirectChat> DirectChats => Set<DirectChat>();
    public DbSet<ModerationLog> ModerationLogs => Set<ModerationLog>();

    protected override void ConfigureConventions(ModelConfigurationBuilder c)
    {
        c.Properties<Role>().HaveConversion<string>();
        c.Properties<ChannelType>().HaveConversion<string>();
        c.Properties<FriendshipStatus>().HaveConversion<string>();
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<User>(e =>
        {
            e.HasIndex(x => x.Email).IsUnique();
            e.HasIndex(x => x.NicknameLower).IsUnique();
            e.ToTable(t =>
            {
                t.HasCheckConstraint("CK_User_Email", "\"Email\" = lower(\"Email\")");
                t.HasCheckConstraint("CK_User_Nickname", "\"NicknameLower\" = lower(\"Nickname\")");
            });
        });

        b.Entity<RefreshToken>(e =>
        {
            e.HasIndex(x => x.TokenHash).IsUnique();
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Server>()
            .HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerId)
            .OnDelete(DeleteBehavior.Restrict);

        b.Entity<Member>(e =>
        {
            e.HasKey(x => new { x.ServerId, x.UserId });
            e.HasIndex(x => x.UserId);
            e.HasIndex(x => x.ServerId).IsUnique().HasFilter("\"Role\" = 'OWNER'");
            e.HasOne(x => x.Server).WithMany(s => s.Members).HasForeignKey(x => x.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        b.Entity<Ban>(e =>
        {
            e.HasKey(x => new { x.ServerId, x.UserId });
            e.HasOne(x => x.Server).WithMany().HasForeignKey(x => x.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.BannedBy).WithMany().HasForeignKey(x => x.BannedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Channel>(e =>
        {
            e.HasIndex(x => new { x.ServerId, x.Name }).IsUnique();
            e.HasOne(x => x.Server).WithMany(s => s.Channels).HasForeignKey(x => x.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_Channel_Shape",
                "(\"Type\" = 'TEXT' AND \"ServerId\" IS NOT NULL AND \"Name\" IS NOT NULL) OR " +
                "(\"Type\" = 'DM' AND \"ServerId\" IS NULL AND \"Name\" IS NULL)"));
        });

        b.Entity<Invite>(e =>
        {
            e.HasIndex(x => x.Code).IsUnique();
            e.HasOne(x => x.Server).WithMany().HasForeignKey(x => x.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.CreatedBy).WithMany().HasForeignKey(x => x.CreatedById)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Message>(e =>
        {
            e.HasIndex(x => new { x.ChannelId, x.CreatedAt, x.Id });
            e.HasOne(x => x.Channel).WithMany(c => c.Messages).HasForeignKey(x => x.ChannelId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Author).WithMany().HasForeignKey(x => x.AuthorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        b.Entity<Friendship>(e =>
        {
            e.HasOne(x => x.Requester).WithMany().HasForeignKey(x => x.RequesterId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Addressee).WithMany().HasForeignKey(x => x.AddresseeId)
                .OnDelete(DeleteBehavior.Cascade);
            e.ToTable(t => t.HasCheckConstraint("CK_Friendship_NotSelf",
                "\"RequesterId\" <> \"AddresseeId\""));
        });

        b.Entity<DirectChat>(e =>
        {
            e.HasKey(x => x.ChannelId);
            e.HasIndex(x => new { x.UserAId, x.UserBId }).IsUnique();
            e.HasOne(x => x.Channel).WithOne(c => c.DirectChat)
                .HasForeignKey<DirectChat>(x => x.ChannelId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.UserA).WithMany().HasForeignKey(x => x.UserAId)
                .OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.UserB).WithMany().HasForeignKey(x => x.UserBId)
                .OnDelete(DeleteBehavior.Restrict);
            e.ToTable(t => t.HasCheckConstraint("CK_DirectChat_Order", "\"UserAId\" < \"UserBId\""));
        });

        b.Entity<ModerationLog>(e =>
        {
            e.Property(x => x.Details).HasColumnType("jsonb");
            e.HasIndex(x => new { x.ServerId, x.CreatedAt });
            e.HasOne(x => x.Server).WithMany().HasForeignKey(x => x.ServerId)
                .OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Actor).WithMany().HasForeignKey(x => x.ActorId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Имена таблиц как в ТЗ (User, а не Users) и now() для дат создания
        foreach (var entity in b.Model.GetEntityTypes())
        {
            entity.SetTableName(entity.ClrType.Name);
            foreach (var p in entity.GetProperties())
                if (p.Name is "CreatedAt" or "JoinedAt")
                    p.SetDefaultValueSql("now()");
        }
    }
}