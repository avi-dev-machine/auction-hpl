import uuid
from sqlalchemy import Column, String, Boolean, Integer, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from sqlalchemy import DateTime
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, nullable=False, index=True)
    password_hash = Column(String, nullable=True)  # None for hardcoded users
    role = Column(String, nullable=False, default="player")  # player | captain | manager | auctioneer | admin
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    player = relationship("Player", back_populates="user", uselist=False)
    notifications = relationship("Notification", back_populates="user")


class Player(Base):
    __tablename__ = "players"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    full_name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    email = Column(String, nullable=False, index=True)
    year_of_study = Column(String, nullable=True)
    department = Column(String, nullable=True)
    pref_position_1 = Column(String, nullable=True)
    pref_position_2 = Column(String, nullable=True)
    pref_position_3 = Column(String, nullable=True)
    about = Column(Text, nullable=True)
    avatar_url = Column(String, nullable=True)
    payment_screenshot = Column(String, nullable=True)  # Cloudinary URL
    payment_verified = Column(Boolean, default=False)
    verification_time = Column(DateTime(timezone=True), nullable=True)
    registration_order = Column(Integer, nullable=True)
    auction_status = Column(String, default="pending")  # pending | in_pool | currently_auctioning | sold | unsold
    sold_to_team = Column(UUID(as_uuid=True), ForeignKey("teams.id", ondelete="SET NULL"), nullable=True)
    current_pool = Column(Integer, nullable=True)
    base_price = Column(Integer, default=250)
    sold_price = Column(Integer, nullable=True)
    is_sold = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="player")
    team = relationship("Team", back_populates="players", foreign_keys=[sold_to_team])


class Team(Base):
    __tablename__ = "teams"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    team_name = Column(String, unique=True, nullable=False)
    logo_url = Column(String, nullable=True)
    captain_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    manager_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    purse_remaining = Column(Integer, default=10000)

    players = relationship("Player", back_populates="team", foreign_keys="Player.sold_to_team")
    captain = relationship("User", foreign_keys=[captain_id])
    manager = relationship("User", foreign_keys=[manager_id])


class AuctionPool(Base):
    __tablename__ = "auction_pools"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    pool_name = Column(String, nullable=False)  # Pool A, Pool B ...
    order_number = Column(Integer, nullable=False)
    is_active = Column(Boolean, default=False)
    is_completed = Column(Boolean, default=False)


class AuctionEvent(Base):
    __tablename__ = "auction_events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    player_id = Column(UUID(as_uuid=True), ForeignKey("players.id", ondelete="CASCADE"), nullable=False)
    event_type = Column(String, nullable=False)  # sold | unsold | selected | pool_started
    captain_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    sold_price = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    player = relationship("Player")
    captain = relationship("User")


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="notifications")
