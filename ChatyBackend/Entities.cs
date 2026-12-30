namespace ChatlyBackend.Data;

public enum Role { MEMBER, MODERATOR, ADMIN, OWNER }
public enum ChannelType { TEXT, DM }
public enum FriendshipStatus { PENDING, ACCEPTED }

public class User
{
    public Guid Id { get; set; }
    public required string Email { get; set; }          // сохранять в нижнем регистре
    public required string Nickname { get; set; }
    public required string NicknameLower { get; set; }
    public required string PasswordHash { get; set; }   // argon2, не отдавать в API
    public string? Status { get; set; }
    public string? AvatarKey { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class RefreshToken
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public required string TokenHash { get; set; }
    public DateTime ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public User User { get; set; } = null!;
}

public class Server
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public Guid OwnerId { get; set; }
    public DateTime CreatedAt { get; set; }
    public User Owner { get; set; } = null!;
    public List<Member> Members { get; set; } = [];
    public List<Channel> Channels { get; set; } = [];
}

public class Member
{
    public Guid ServerId { get; set; }
    public Guid UserId { get; set; }
    public Role Role { get; set; }
    public DateTime JoinedAt { get; set; }
    public Server Server { get; set; } = null!;
    public User User { get; set; } = null!;
}

public class Ban
{
    public Guid ServerId { get; set; }
    public Guid UserId { get; set; }
    public Guid BannedById { get; set; }
    public string? Reason { get; set; }
    public DateTime CreatedAt { get; set; }
    public Server Server { get; set; } = null!;
    public User User { get; set; } = null!;
    public User BannedBy { get; set; } = null!;
}

public class Channel
{
    public Guid Id { get; set; }
    public Guid? ServerId { get; set; }   // null для DM
    public string? Name { get; set; }     // null для DM
    public ChannelType Type { get; set; }
    public DateTime CreatedAt { get; set; }
    public Server? Server { get; set; }
    public DirectChat? DirectChat { get; set; }
    public List<Message> Messages { get; set; } = [];
}

public class Invite
{
    public Guid Id { get; set; }
    public Guid ServerId { get; set; }
    public required string Code { get; set; }
    public Guid CreatedById { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? RevokedAt { get; set; }
    public DateTime CreatedAt { get; set; }
    public Server Server { get; set; } = null!;
    public User CreatedBy { get; set; } = null!;
}

public class Message
{
    public Guid Id { get; set; }
    public Guid ChannelId { get; set; }
    public Guid AuthorId { get; set; }
    public required string Content { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? EditedAt { get; set; }
    public Channel Channel { get; set; } = null!;
    public User Author { get; set; } = null!;
}

public class Friendship
{
    public Guid Id { get; set; }
    public Guid RequesterId { get; set; }
    public Guid AddresseeId { get; set; }
    public FriendshipStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public User Requester { get; set; } = null!;
    public User Addressee { get; set; } = null!;
}

public class DirectChat
{
    public Guid ChannelId { get; set; }
    public Guid UserAId { get; set; }   // меньший из двух id
    public Guid UserBId { get; set; }
    public DateTime CreatedAt { get; set; }
    public Channel Channel { get; set; } = null!;
    public User UserA { get; set; } = null!;
    public User UserB { get; set; } = null!;

    // Создаёт канал и чат с правильным порядком пользователей
    public static DirectChat Create(Guid first, Guid second) => new()
    {
        UserAId = first.CompareTo(second) < 0 ? first : second,
        UserBId = first.CompareTo(second) < 0 ? second : first,
        Channel = new Channel { Type = ChannelType.DM }
    };
}

public class ModerationLog
{
    public Guid Id { get; set; }
    public Guid ServerId { get; set; }
    public Guid ActorId { get; set; }
    public Guid? TargetId { get; set; }
    public required string Action { get; set; }
    public string? Details { get; set; }   // JSON
    public DateTime CreatedAt { get; set; }
    public Server Server { get; set; } = null!;
    public User Actor { get; set; } = null!;
}