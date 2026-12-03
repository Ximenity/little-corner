from __future__ import annotations

import hashlib
import json
import os
import secrets
import uuid
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any, Optional

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint, create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker
from sqlalchemy.exc import IntegrityError

ROOT = Path(__file__).resolve().parent.parent
UPLOAD_DIR = ROOT / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
# Keep the original database filename so existing Petal House data is reused safely.
DB_PATH = ROOT / "data" / "petal_house.db"
DB_PATH.parent.mkdir(parents=True, exist_ok=True)
DATABASE_URL = os.getenv("DATABASE_URL", f"sqlite:///{DB_PATH.as_posix()}")
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {})
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


class Space(Base):
    __tablename__ = "spaces"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(100), default="Our little corner")
    invite_code: Mapped[str] = mapped_column(String(30), unique=True, index=True)
    theme: Mapped[str] = mapped_column(String(20), default="#aeb58a")  # legacy accent value, retained for existing databases
    description: Mapped[str] = mapped_column(String(240), default="A small shared space for two.")
    points_name: Mapped[str] = mapped_column(String(60), default="Good Boy Points")
    points_singular: Mapped[str] = mapped_column(String(60), default="Good Boy Point")
    points_plural: Mapped[str] = mapped_column(String(60), default="Good Boy Points")
    home_background_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    quote: Mapped[str] = mapped_column(String(240), default="A little place for everything we grow together.")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class Account(Base):
    __tablename__ = "accounts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(80))
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(260))
    role: Mapped[str] = mapped_column(String(20))  # OWNER, PUPPY, KITTEN
    points: Mapped[int] = mapped_column(Integer, default=0)
    session_token: Mapped[Optional[str]] = mapped_column(String(100), nullable=True, index=True)
    theme_key: Mapped[str] = mapped_column(String(20), default="green")
    avatar_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    preferences: Mapped[str] = mapped_column(Text, default="{}")
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)
    space: Mapped[Space] = relationship()


class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    detail: Mapped[str] = mapped_column(Text, default="")
    points: Mapped[int] = mapped_column(Integer, default=10)
    status: Mapped[str] = mapped_column(String(20), default="OPEN")  # OPEN, SUBMITTED, DONE
    assignee_id: Mapped[Optional[int]] = mapped_column(ForeignKey("accounts.id"), nullable=True)
    created_by_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    assignee: Mapped[Optional[Account]] = relationship(foreign_keys=[assignee_id])


class JournalPost(Base):
    __tablename__ = "journal_posts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(140), default="A little note")
    body: Mapped[str] = mapped_column(Text)
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    author_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    author: Mapped[Account] = relationship()


class AlbumItem(Base):
    __tablename__ = "album_items"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    caption: Mapped[str] = mapped_column(String(180), default="A moment to keep")
    image_url: Mapped[str] = mapped_column(String(500))
    author_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    author: Mapped[Account] = relationship()


class Habit(Base):
    __tablename__ = "habits"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    detail: Mapped[str] = mapped_column(String(240), default="")
    frequency: Mapped[str] = mapped_column(String(40), default="Daily")
    streak: Mapped[int] = mapped_column(Integer, default=0)
    last_check: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)


class Goal(Base):
    __tablename__ = "goals"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    detail: Mapped[str] = mapped_column(String(240), default="")
    progress: Mapped[int] = mapped_column(Integer, default=0)
    target: Mapped[int] = mapped_column(Integer, default=10)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)


class Reward(Base):
    __tablename__ = "rewards"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(120))
    detail: Mapped[str] = mapped_column(String(240), default="")
    cost: Mapped[int] = mapped_column(Integer, default=50)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id"), index=True)


class PointEvent(Base):
    __tablename__ = "point_events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    actor_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"))
    amount: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class RewardClaim(Base):
    """Immutable snapshot of a reward redeemed by a member."""
    __tablename__ = "reward_claims"
    __table_args__ = (
        UniqueConstraint("reward_id", "account_id", name="uq_reward_claim_account_reward"),
        UniqueConstraint("idempotency_key", name="uq_reward_claim_idempotency_key"),
    )
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    reward_id: Mapped[Optional[int]] = mapped_column(ForeignKey("rewards.id", ondelete="SET NULL"), nullable=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("accounts.id"), index=True)
    account_name: Mapped[str] = mapped_column(String(80))
    account_role: Mapped[str] = mapped_column(String(20))
    reward_title: Mapped[str] = mapped_column(String(120))
    reward_detail: Mapped[str] = mapped_column(String(240), default="")
    points_spent: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(String(20), default="REDEEMED")
    idempotency_key: Mapped[str] = mapped_column(String(80))
    claimed_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


def migrate_schema() -> None:
    """Add new settings columns without dropping or rewriting existing user data."""
    additions = {
        "spaces": {
            "description": "VARCHAR(240) NOT NULL DEFAULT 'A small shared space for two.'",
            "points_name": "VARCHAR(60) NOT NULL DEFAULT 'Good Boy Points'",
            "points_singular": "VARCHAR(60) NOT NULL DEFAULT 'Good Boy Point'",
            "points_plural": "VARCHAR(60) NOT NULL DEFAULT 'Good Boy Points'",
            "home_background_url": "VARCHAR(500)",
        },
        "accounts": {
            "theme_key": "VARCHAR(20) NOT NULL DEFAULT 'green'",
            "avatar_url": "VARCHAR(500)",
            "preferences": "TEXT NOT NULL DEFAULT '{}'",
        },
    }
    with engine.begin() as connection:
        inspector = inspect(engine)
        for table_name, columns in additions.items():
            existing = {column["name"] for column in inspector.get_columns(table_name)}
            for column_name, definition in columns.items():
                if column_name not in existing:
                    connection.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {definition}"))


migrate_schema()

THEME_HEX = {"green": "#aeb58a", "blue": "#a8bfd0", "pink": "#d8b2b7", "purple": "#bcb0cf", "yellow": "#d9cb91"}
VALID_THEMES = set(THEME_HEX)

app = FastAPI(title="Little Corner API", version="1.2.0", description="A little shared world for two.")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 210_000).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt, expected = stored.split("$", 1)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 210_000).hex()
        return secrets.compare_digest(actual, expected)
    except ValueError:
        return False


def get_current_user(authorization: Optional[str] = Header(default=None), db: Session = Depends(get_db)) -> Account:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Please sign in to continue.")
    token = authorization.split(" ", 1)[1].strip()
    user = db.query(Account).filter(Account.session_token == token).first()
    if not user:
        raise HTTPException(status_code=401, detail="Your session has expired. Please sign in again.")
    return user


def require_owner(user: Account):
    if user.role != "OWNER":
        raise HTTPException(status_code=403, detail="Only the Owner can do that.")


def safe_account(user: Account):
    try:
        preferences = json.loads(user.preferences or "{}")
    except (TypeError, json.JSONDecodeError):
        preferences = {}
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "points": user.points,
            "theme_key": user.theme_key if user.theme_key in VALID_THEMES else "green",
            "avatar_url": user.avatar_url, "preferences": preferences}


def task_data(task: Task):
    return {"id": task.id, "title": task.title, "detail": task.detail, "points": task.points,
            "status": task.status, "assignee_id": task.assignee_id,
            "assignee_name": task.assignee.name if task.assignee else "Anyone",
            "created_at": task.created_at.isoformat()}


def post_data(post: JournalPost):
    return {"id": post.id, "title": post.title, "body": post.body, "image_url": post.image_url,
            "author": post.author.name, "author_id": post.author_id, "created_at": post.created_at.isoformat()}


def album_data(item: AlbumItem):
    return {"id": item.id, "caption": item.caption, "image_url": item.image_url,
            "author": item.author.name, "author_id": item.author_id, "created_at": item.created_at.isoformat()}


def reward_claim_data(claim: RewardClaim):
    return {"id": claim.id, "reward_id": claim.reward_id, "account_id": claim.account_id,
            "account_name": claim.account_name, "account_role": claim.account_role,
            "title": claim.reward_title, "detail": claim.reward_detail, "cost": claim.points_spent,
            "status": claim.status, "claimed_at": claim.claimed_at.isoformat()}


class OwnerRegister(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)
    space_name: str = Field(min_length=2, max_length=100)


class JoinRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(min_length=8, max_length=100)
    invite_code: str
    role: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TaskCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    detail: str = ""
    points: int = Field(default=10, ge=0, le=10000)
    assignee_id: Optional[int] = None


class ReviewRequest(BaseModel):
    approved: bool
    points: Optional[int] = Field(default=None, ge=0, le=10000)
    feedback: str = ""


class PostCreate(BaseModel):
    title: str = Field(default="A little note", max_length=140)
    body: str = Field(min_length=1, max_length=5000)
    image_url: Optional[str] = None


class HabitCreate(BaseModel):
    title: str = Field(min_length=2, max_length=100)
    detail: str = ""
    frequency: str = "Daily"


class GoalCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    detail: str = ""
    target: int = Field(default=10, ge=1, le=100000)


class GoalProgress(BaseModel):
    amount: int = Field(default=1, ge=1, le=1000)


class RewardCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    detail: str = ""
    cost: int = Field(default=50, ge=1, le=100000)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    detail: Optional[str] = Field(default=None, max_length=5000)
    points: Optional[int] = Field(default=None, ge=0, le=10000)
    assignee_id: Optional[int] = None


class PostUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=140)
    body: Optional[str] = Field(default=None, min_length=1, max_length=5000)
    image_url: Optional[str] = Field(default=None, max_length=500)


class AlbumUpdate(BaseModel):
    caption: Optional[str] = Field(default=None, max_length=180)


class HabitUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=100)
    detail: Optional[str] = Field(default=None, max_length=240)
    frequency: Optional[str] = Field(default=None, min_length=2, max_length=40)


class GoalUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    detail: Optional[str] = Field(default=None, max_length=240)
    target: Optional[int] = Field(default=None, ge=1, le=100000)


class RewardUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=120)
    detail: Optional[str] = Field(default=None, max_length=240)
    cost: Optional[int] = Field(default=None, ge=1, le=100000)


class RewardClaimRequest(BaseModel):
    idempotency_key: str = Field(min_length=8, max_length=80)


class PointAdjustment(BaseModel):
    account_id: int
    amount: int = Field(ge=-10000, le=10000)
    reason: str = Field(min_length=2, max_length=200)


class SpaceUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=240)
    quote: str = Field(max_length=240)
    points_name: str = Field(default="Good Boy Points", min_length=2, max_length=60)
    points_singular: str = Field(default="Good Boy Point", min_length=1, max_length=60)
    points_plural: str = Field(default="Good Boy Points", min_length=1, max_length=60)


class AccountUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    email: Optional[EmailStr] = None


class AccountPreferencesUpdate(BaseModel):
    theme_key: Optional[str] = Field(default=None, pattern=r"^(green|blue|pink|purple|yellow)$")
    preferences: Optional[dict[str, Any]] = None


class PasswordChange(BaseModel):
    current_password: str = Field(min_length=1, max_length=100)
    new_password: str = Field(min_length=8, max_length=100)


class SpaceMemberNameUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=80)


@app.get("/api/health")
def health():
    return {"status": "ok", "app": "Little Corner"}


@app.post("/api/auth/register-owner")
def register_owner(payload: OwnerRegister, db: Session = Depends(get_db)):
    if db.query(Account).filter(Account.email == payload.email.lower()).first():
        raise HTTPException(status_code=409, detail="That email is already registered.")
    code = secrets.token_hex(3).upper()
    while db.query(Space).filter(Space.invite_code == code).first():
        code = secrets.token_hex(3).upper()
    space = Space(name=payload.space_name, invite_code=code)
    db.add(space)
    db.flush()
    user = Account(name=payload.name, email=payload.email.lower(), password_hash=hash_password(payload.password),
                   role="OWNER", points=0, session_token=secrets.token_urlsafe(36), space_id=space.id)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": user.session_token, "user": safe_account(user), "space": {"name": space.name, "invite_code": code}}


@app.post("/api/auth/join")
def join_space(payload: JoinRequest, db: Session = Depends(get_db)):
    role = payload.role.upper()
    if role not in {"PUPPY", "KITTEN"}:
        raise HTTPException(status_code=400, detail="Choose Puppy or Kitten to join a space.")
    if db.query(Account).filter(Account.email == payload.email.lower()).first():
        raise HTTPException(status_code=409, detail="That email is already registered.")
    space = db.query(Space).filter(Space.invite_code == payload.invite_code.strip().upper()).first()
    if not space:
        raise HTTPException(status_code=404, detail="We couldn't find a space with that invite code.")
    existing_pet = db.query(Account).filter(Account.space_id == space.id, Account.role.in_(["PUPPY", "KITTEN"])).first()
    if existing_pet:
        raise HTTPException(status_code=409, detail="This little space already has its Puppy or Kitten account. It is made for two.")
    user = Account(name=payload.name, email=payload.email.lower(), password_hash=hash_password(payload.password),
                   role=role, points=0, session_token=secrets.token_urlsafe(36), space_id=space.id)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"token": user.session_token, "user": safe_account(user), "space": {"name": space.name, "invite_code": space.invite_code}}


@app.post("/api/auth/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(Account).filter(Account.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect.")
    user.session_token = secrets.token_urlsafe(36)
    db.commit()
    return {"token": user.session_token, "user": safe_account(user), "space": {"name": user.space.name, "invite_code": user.space.invite_code}}


@app.post("/api/auth/logout")
def logout(user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    user.session_token = None
    db.commit()
    return {"ok": True}


@app.get("/api/dashboard")
def dashboard(user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    sid = user.space_id
    members = db.query(Account).filter(Account.space_id == sid).order_by(Account.id).all()
    tasks = db.query(Task).filter(Task.space_id == sid).order_by(Task.created_at.desc()).all()
    posts = db.query(JournalPost).filter(JournalPost.space_id == sid).order_by(JournalPost.created_at.desc()).limit(20).all()
    album = db.query(AlbumItem).filter(AlbumItem.space_id == sid).order_by(AlbumItem.created_at.desc()).limit(30).all()
    habits = db.query(Habit).filter(Habit.space_id == sid).order_by(Habit.id.desc()).all()
    goals = db.query(Goal).filter(Goal.space_id == sid).order_by(Goal.id.desc()).all()
    rewards = db.query(Reward).filter(Reward.space_id == sid, Reward.active == True).order_by(Reward.id.desc()).all()
    claims_query = db.query(RewardClaim).filter(RewardClaim.account_id.in_([m.id for m in members]))
    if user.role != "OWNER":
        claims_query = claims_query.filter(RewardClaim.account_id == user.id)
    redeemed_rewards = claims_query.order_by(RewardClaim.claimed_at.desc()).all()
    events = db.query(PointEvent).filter(PointEvent.account_id.in_([m.id for m in members])).order_by(PointEvent.created_at.desc()).limit(12).all()
    event_rows = []
    for e in events:
        account = db.get(Account, e.account_id)
        if account and account.id != user.id:
            try:
                account_preferences = json.loads(account.preferences or "{}")
            except (TypeError, json.JSONDecodeError):
                account_preferences = {}
            if account_preferences.get("share_balance") is False:
                continue
        actor = db.get(Account, e.actor_id)
        event_rows.append({"id": e.id, "amount": e.amount, "reason": e.reason,
                           "account_name": account.name if account else "Someone",
                           "actor_name": actor.name if actor else "Someone", "created_at": e.created_at.isoformat()})
    member_rows = []
    for member in members:
        row = safe_account(member)
        if member.id != user.id and row["preferences"].get("share_balance") is False:
            row["points"] = None
        member_rows.append(row)
    return {
        "me": safe_account(user),
        "space": {"name": user.space.name, "description": user.space.description, "invite_code": user.space.invite_code,
                  "theme": user.space.theme, "quote": user.space.quote,
                  "points_name": user.space.points_name, "points_singular": user.space.points_singular,
                  "points_plural": user.space.points_plural,
                  "home_background_url": user.space.home_background_url},
        "members": member_rows,
        "tasks": [task_data(t) for t in tasks],
        "posts": [post_data(p) for p in posts],
        "album": [album_data(a) for a in album],
        "habits": [{"id": h.id, "title": h.title, "detail": h.detail, "frequency": h.frequency, "streak": h.streak,
                    "checked_today": h.last_check == date.today()} for h in habits],
        "goals": [{"id": g.id, "title": g.title, "detail": g.detail, "progress": g.progress, "target": g.target} for g in goals],
        "rewards": [{"id": r.id, "title": r.title, "detail": r.detail, "cost": r.cost} for r in rewards],
        "redeemed_rewards": [reward_claim_data(claim) for claim in redeemed_rewards],
        "point_events": event_rows,
    }


@app.post("/api/tasks")
def create_task(payload: TaskCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    if payload.assignee_id is not None:
        assigned = db.query(Account).filter(Account.id == payload.assignee_id, Account.space_id == user.space_id).first()
        if not assigned or assigned.role == "OWNER":
            raise HTTPException(status_code=400, detail="Choose a Puppy or Kitten in your space.")
    task = Task(title=payload.title, detail=payload.detail, points=payload.points, assignee_id=payload.assignee_id,
                created_by_id=user.id, space_id=user.space_id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task_data(task)


@app.post("/api/tasks/{task_id}/submit")
def submit_task(task_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "OWNER":
        raise HTTPException(status_code=403, detail="The Puppy or Kitten submits completed tasks.")
    task = db.query(Task).filter(Task.id == task_id, Task.space_id == user.space_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    if task.assignee_id not in (None, user.id):
        raise HTTPException(status_code=403, detail="This task belongs to someone else.")
    if task.status != "OPEN":
        raise HTTPException(status_code=409, detail="This task has already been submitted or completed.")
    task.assignee_id = user.id
    task.status = "SUBMITTED"
    db.commit()
    return task_data(task)


@app.patch("/api/tasks/{task_id}/review")
def review_task(task_id: int, payload: ReviewRequest, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    task = db.query(Task).filter(Task.id == task_id, Task.space_id == user.space_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    if task.status != "SUBMITTED":
        raise HTTPException(status_code=409, detail="Only submitted tasks can be reviewed.")
    if payload.approved:
        amount = task.points if payload.points is None else payload.points
        task.status = "DONE"
        recipient = db.get(Account, task.assignee_id)
        recipient.points += amount
        db.add(PointEvent(account_id=recipient.id, actor_id=user.id, amount=amount,
                          reason=f"Task approved: {task.title}"))
    else:
        task.status = "OPEN"
        task.assignee_id = None
    db.commit()
    return {"ok": True, "status": task.status}


@app.patch("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    task = db.query(Task).filter(Task.id == task_id, Task.space_id == user.space_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    changes = payload.model_dump(exclude_unset=True)
    if "assignee_id" in changes and changes["assignee_id"] is not None:
        assigned = db.query(Account).filter(Account.id == changes["assignee_id"], Account.space_id == user.space_id).first()
        if not assigned or assigned.role == "OWNER":
            raise HTTPException(status_code=400, detail="Choose a Puppy or Kitten in your space.")
    for field, value in changes.items():
        setattr(task, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(task)
    return task_data(task)


@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    task = db.query(Task).filter(Task.id == task_id, Task.space_id == user.space_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")
    db.delete(task)
    db.commit()
    return {"ok": True}


@app.post("/api/points/adjust")
def adjust_points(payload: PointAdjustment, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    recipient = db.query(Account).filter(Account.id == payload.account_id, Account.space_id == user.space_id).first()
    if not recipient or recipient.role == "OWNER":
        raise HTTPException(status_code=404, detail="Choose a Puppy or Kitten in your space.")
    previous_points = recipient.points
    recipient.points = max(0, recipient.points + payload.amount)
    applied = recipient.points - previous_points
    # Record the amount actually applied, while never allowing the balance below zero.
    db.add(PointEvent(account_id=recipient.id, actor_id=user.id, amount=applied, reason=payload.reason))
    db.commit()
    return {"ok": True, "points": recipient.points}


@app.post("/api/posts")
def create_post(payload: PostCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    post = JournalPost(title=payload.title or "A little note", body=payload.body, image_url=payload.image_url,
                       author_id=user.id, space_id=user.space_id)
    db.add(post)
    db.commit()
    db.refresh(post)
    return post_data(post)


@app.patch("/api/posts/{post_id}")
def update_post(post_id: int, payload: PostUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    post = db.query(JournalPost).filter(JournalPost.id == post_id, JournalPost.space_id == user.space_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    if user.role != "OWNER" and post.author_id != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own journal entries.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(post, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(post)
    return post_data(post)


@app.delete("/api/posts/{post_id}")
def delete_post(post_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    post = db.query(JournalPost).filter(JournalPost.id == post_id, JournalPost.space_id == user.space_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
    if user.role != "OWNER" and post.author_id != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own journal entries.")
    db.delete(post)
    db.commit()
    return {"ok": True}


@app.post("/api/album/upload")
def upload_album_image(caption: str = Form("A moment to keep"), file: UploadFile = File(...),
                       user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please choose an image file.")
    content = file.file.read(8 * 1024 * 1024 + 1)
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Images must be 8 MB or smaller.")
    ext = Path(file.filename or "image.jpg").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / filename).write_bytes(content)
    item = AlbumItem(caption=caption[:180], image_url=f"/uploads/{filename}", author_id=user.id, space_id=user.space_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return album_data(item)


@app.post("/api/album")
def add_album_link(payload: PostCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if not payload.image_url:
        raise HTTPException(status_code=400, detail="An image URL is required.")
    item = AlbumItem(caption=payload.title[:180], image_url=payload.image_url, author_id=user.id, space_id=user.space_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return album_data(item)


@app.patch("/api/album/{item_id}")
def update_album_item(item_id: int, payload: AlbumUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(AlbumItem).filter(AlbumItem.id == item_id, AlbumItem.space_id == user.space_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Album memory not found.")
    if user.role != "OWNER" and item.author_id != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own album memories.")
    if payload.caption is not None:
        item.caption = payload.caption.strip()
    db.commit()
    db.refresh(item)
    return album_data(item)


@app.post("/api/album/{item_id}/replace-image")
def replace_album_image(item_id: int, file: UploadFile = File(...), caption: Optional[str] = Form(default=None),
                        user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(AlbumItem).filter(AlbumItem.id == item_id, AlbumItem.space_id == user.space_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Album memory not found.")
    if user.role != "OWNER" and item.author_id != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own album memories.")
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please choose an image file.")
    content = file.file.read(8 * 1024 * 1024 + 1)
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Images must be 8 MB or smaller.")
    ext = Path(file.filename or "image.jpg").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ".jpg"
    filename = f"{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / filename).write_bytes(content)
    previous_url = item.image_url
    item.image_url = f"/uploads/{filename}"
    if caption is not None:
        item.caption = caption[:180].strip()
    db.commit()
    db.refresh(item)
    if previous_url and previous_url.startswith("/uploads/"):
        previous_file = UPLOAD_DIR / Path(previous_url).name
        if previous_file.parent.resolve() == UPLOAD_DIR.resolve() and previous_file.exists():
            previous_file.unlink(missing_ok=True)
    return album_data(item)


@app.delete("/api/album/{item_id}")
def delete_album_item(item_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(AlbumItem).filter(AlbumItem.id == item_id, AlbumItem.space_id == user.space_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Album memory not found.")
    if user.role != "OWNER" and item.author_id != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own album memories.")
    image_url = item.image_url
    db.delete(item)
    db.commit()
    if image_url and image_url.startswith("/uploads/"):
        image_file = UPLOAD_DIR / Path(image_url).name
        if image_file.parent.resolve() == UPLOAD_DIR.resolve() and image_file.exists():
            image_file.unlink(missing_ok=True)
    return {"ok": True}


@app.post("/api/habits")
def create_habit(payload: HabitCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    habit = Habit(title=payload.title, detail=payload.detail, frequency=payload.frequency, space_id=user.space_id)
    db.add(habit)
    db.commit()
    return {"ok": True}


@app.patch("/api/habits/{habit_id}")
def update_habit(habit_id: int, payload: HabitUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.space_id == user.space_id).first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(habit, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return {"ok": True}


@app.delete("/api/habits/{habit_id}")
def delete_habit(habit_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.space_id == user.space_id).first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    db.delete(habit)
    db.commit()
    return {"ok": True}


@app.post("/api/habits/{habit_id}/checkin")
def checkin_habit(habit_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.space_id == user.space_id).first()
    if not habit:
        raise HTTPException(status_code=404, detail="Habit not found.")
    today = date.today()
    if habit.last_check == today:
        raise HTTPException(status_code=409, detail="This habit is already checked for today.")
    habit.streak = habit.streak + 1 if habit.last_check == today - timedelta(days=1) else 1
    habit.last_check = today
    awarded = 5 if user.role != "OWNER" else 0
    if awarded:
        user.points += awarded
        db.add(PointEvent(account_id=user.id, actor_id=user.id, amount=awarded, reason=f"Habit check-in: {habit.title}"))
    db.commit()
    return {"ok": True, "streak": habit.streak, "points_awarded": awarded}


@app.post("/api/goals")
def create_goal(payload: GoalCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    db.add(Goal(title=payload.title, detail=payload.detail, target=payload.target, space_id=user.space_id))
    db.commit()
    return {"ok": True}


@app.patch("/api/goals/{goal_id}")
def update_goal(goal_id: int, payload: GoalUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    goal = db.query(Goal).filter(Goal.id == goal_id, Goal.space_id == user.space_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    changes = payload.model_dump(exclude_unset=True)
    if "target" in changes and changes["target"] < goal.progress:
        raise HTTPException(status_code=400, detail="The target cannot be lower than the progress already completed.")
    for field, value in changes.items():
        setattr(goal, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return {"ok": True}


@app.delete("/api/goals/{goal_id}")
def delete_goal(goal_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    goal = db.query(Goal).filter(Goal.id == goal_id, Goal.space_id == user.space_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    db.delete(goal)
    db.commit()
    return {"ok": True}


@app.post("/api/goals/{goal_id}/progress")
def add_goal_progress(goal_id: int, payload: GoalProgress, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(Goal).filter(Goal.id == goal_id, Goal.space_id == user.space_id).first()
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found.")
    if goal.progress >= goal.target:
        raise HTTPException(status_code=409, detail="This goal has already been completed.")
    previous_progress = goal.progress
    goal.progress = min(goal.target, goal.progress + payload.amount)
    completed_steps = goal.progress - previous_progress
    awarded = completed_steps * 5 if user.role != "OWNER" else 0
    if awarded:
        user.points += awarded
        db.add(PointEvent(account_id=user.id, actor_id=user.id, amount=awarded, reason=f"A step towards: {goal.title}"))
    db.commit()
    return {"ok": True, "progress": goal.progress, "points_awarded": awarded}


@app.post("/api/rewards")
def create_reward(payload: RewardCreate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    db.add(Reward(title=payload.title, detail=payload.detail, cost=payload.cost, space_id=user.space_id))
    db.commit()
    return {"ok": True}


@app.patch("/api/rewards/{reward_id}")
def update_reward(reward_id: int, payload: RewardUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    reward = db.query(Reward).filter(Reward.id == reward_id, Reward.space_id == user.space_id, Reward.active == True).first()
    if not reward:
        raise HTTPException(status_code=404, detail="Reward not found.")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(reward, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    return {"ok": True}


@app.delete("/api/rewards/{reward_id}")
def delete_reward(reward_id: int, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    reward = db.query(Reward).filter(Reward.id == reward_id, Reward.space_id == user.space_id, Reward.active == True).first()
    if not reward:
        raise HTTPException(status_code=404, detail="Reward not found.")
    # Soft-delete the catalogue item: immutable claim snapshots remain available in the history.
    reward.active = False
    db.commit()
    return {"ok": True}


@app.post("/api/rewards/{reward_id}/claim")
def claim_reward(reward_id: int, payload: Optional[RewardClaimRequest] = None,
                 user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if user.role == "OWNER":
        raise HTTPException(status_code=403, detail="Only a Puppy or Kitten can claim a reward.")
    request_key = payload.idempotency_key if payload else secrets.token_urlsafe(24)
    if not request_key or len(request_key) > 80:
        raise HTTPException(status_code=400, detail="A valid claim request key is required.")

    existing_key = db.query(RewardClaim).filter(RewardClaim.idempotency_key == request_key).first()
    if existing_key:
        if existing_key.account_id != user.id or existing_key.reward_id != reward_id:
            raise HTTPException(status_code=409, detail="This claim request was already used.")
        return {"ok": True, "idempotent": True, "points": user.points, "claim": reward_claim_data(existing_key)}

    reward = db.query(Reward).filter(Reward.id == reward_id, Reward.space_id == user.space_id, Reward.active == True).first()
    if not reward:
        raise HTTPException(status_code=404, detail="Reward not found.")

    existing_reward = db.query(RewardClaim).filter(RewardClaim.reward_id == reward.id, RewardClaim.account_id == user.id).first()
    if existing_reward:
        raise HTTPException(status_code=409, detail="You have already claimed this reward.")
    if user.points < reward.cost:
        raise HTTPException(status_code=400, detail=f"You need a few more {user.space.points_plural} for this one.")

    # The conditional update makes the balance check/debit atomic. The unique constraints
    # prevent duplicate claims even if the client submits the same request twice.
    debit = db.query(Account).filter(Account.id == user.id, Account.space_id == user.space_id,
                                     Account.points >= reward.cost).update(
        {Account.points: Account.points - reward.cost}, synchronize_session=False)
    if debit != 1:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"You need a few more {user.space.points_plural} for this one.")

    claim = RewardClaim(reward_id=reward.id, account_id=user.id, account_name=user.name, account_role=user.role,
                        reward_title=reward.title, reward_detail=reward.detail, points_spent=reward.cost,
                        status="REDEEMED", idempotency_key=request_key)
    db.add(claim)
    db.add(PointEvent(account_id=user.id, actor_id=user.id, amount=-reward.cost,
                      reason=f"Reward claimed: {reward.title}"))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        existing_key = db.query(RewardClaim).filter(RewardClaim.idempotency_key == request_key).first()
        if existing_key and existing_key.account_id == user.id and existing_key.reward_id == reward.id:
            db.refresh(user)
            return {"ok": True, "idempotent": True, "points": user.points, "claim": reward_claim_data(existing_key)}
        raise HTTPException(status_code=409, detail="This reward has already been claimed.")
    db.refresh(user)
    db.refresh(claim)
    return {"ok": True, "idempotent": False, "points": user.points, "claim": reward_claim_data(claim)}


@app.patch("/api/account")
def update_account(payload: AccountUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.name is not None:
        user.name = payload.name.strip()
    if payload.email is not None:
        email = str(payload.email).lower()
        existing = db.query(Account).filter(Account.email == email, Account.id != user.id).first()
        if existing:
            raise HTTPException(status_code=409, detail="That email address is already in use.")
        user.email = email
    db.commit()
    db.refresh(user)
    return {"ok": True, "user": safe_account(user)}


@app.patch("/api/account/preferences")
def update_account_preferences(payload: AccountPreferencesUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if payload.theme_key is not None:
        if payload.theme_key not in VALID_THEMES:
            raise HTTPException(status_code=400, detail="Choose one of the five available colour themes.")
        user.theme_key = payload.theme_key
    if payload.preferences is not None:
        current = safe_account(user)["preferences"]
        current.update(payload.preferences)
        user.preferences = json.dumps(current)
    db.commit()
    db.refresh(user)
    return {"ok": True, "user": safe_account(user)}


@app.post("/api/account/password")
def change_password(payload: PasswordChange, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Your current password is incorrect.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"ok": True}


@app.post("/api/account/avatar")
def upload_avatar(file: UploadFile = File(...), user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    content_type = file.content_type or ""
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Please choose an image file.")
    content = file.file.read(5 * 1024 * 1024 + 1)
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Profile images must be 5 MB or smaller.")
    ext = Path(file.filename or "avatar.jpg").suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ".jpg"
    filename = f"avatar-{user.id}-{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / filename).write_bytes(content)
    user.avatar_url = f"/uploads/{filename}"
    db.commit()
    return {"ok": True, "avatar_url": user.avatar_url}


@app.patch("/api/space")
def update_space(payload: SpaceUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    user.space.name = payload.name.strip()
    user.space.description = payload.description.strip()
    user.space.quote = payload.quote.strip()
    user.space.points_name = payload.points_name.strip()
    user.space.points_singular = payload.points_singular.strip()
    user.space.points_plural = payload.points_plural.strip()
    db.commit()
    return {"ok": True}


def require_home_background_manager(user: Account) -> None:
    # Background customization is intentionally available to the Owner and Puppy.
    if user.role not in {"OWNER", "PUPPY"}:
        raise HTTPException(status_code=403, detail="Only the Owner or Puppy can customize the Home background.")


@app.post("/api/space/home-background")
def upload_home_background(
    file: UploadFile = File(...),
    user: Account = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_home_background_manager(user)
    content_type = (file.content_type or "").lower()
    extension_by_type = {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
        "image/gif": ".gif",
    }
    extension = extension_by_type.get(content_type)
    if not extension:
        raise HTTPException(status_code=400, detail="Please choose a JPG, PNG, WEBP or GIF image.")
    content = file.file.read(8 * 1024 * 1024 + 1)
    if not content:
        raise HTTPException(status_code=400, detail="The selected image is empty.")
    if len(content) > 8 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Home background images must be 8 MB or smaller.")

    filename = f"home-background-{user.space_id}-{uuid.uuid4().hex}{extension}"
    destination = UPLOAD_DIR / filename
    destination.write_bytes(content)
    previous_url = user.space.home_background_url
    user.space.home_background_url = f"/uploads/{filename}"
    try:
        db.commit()
    except Exception:
        db.rollback()
        destination.unlink(missing_ok=True)
        raise

    # Remove only the previous custom background owned by this app; never touch theme assets.
    if previous_url and previous_url.startswith("/uploads/"):
        previous_file = (UPLOAD_DIR / Path(previous_url).name).resolve()
        if previous_file.parent == UPLOAD_DIR.resolve() and previous_file.name.startswith(f"home-background-{user.space_id}-"):
            previous_file.unlink(missing_ok=True)
    return {"ok": True, "home_background_url": user.space.home_background_url}


@app.delete("/api/space/home-background")
def restore_home_background(
    user: Account = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_home_background_manager(user)
    previous_url = user.space.home_background_url
    user.space.home_background_url = None
    db.commit()
    if previous_url and previous_url.startswith("/uploads/"):
        previous_file = (UPLOAD_DIR / Path(previous_url).name).resolve()
        if previous_file.parent == UPLOAD_DIR.resolve() and previous_file.name.startswith(f"home-background-{user.space_id}-"):
            previous_file.unlink(missing_ok=True)
    return {"ok": True, "home_background_url": None}


@app.post("/api/space/invite-code")
def regenerate_invite_code(user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    code = secrets.token_hex(3).upper()
    while db.query(Space).filter(Space.invite_code == code, Space.id != user.space_id).first():
        code = secrets.token_hex(3).upper()
    user.space.invite_code = code
    db.commit()
    return {"ok": True, "invite_code": code}


@app.patch("/api/space/members/{account_id}")
def rename_space_member(account_id: int, payload: SpaceMemberNameUpdate, user: Account = Depends(get_current_user), db: Session = Depends(get_db)):
    require_owner(user)
    member = db.query(Account).filter(Account.id == account_id, Account.space_id == user.space_id).first()
    if not member:
        raise HTTPException(status_code=404, detail="That person is not in your space.")
    if member.role == "OWNER":
        raise HTTPException(status_code=400, detail="Change your own name in Account Settings.")
    member.name = payload.name.strip()
    db.commit()
    return {"ok": True, "member": safe_account(member)}


def seed_demo_data():
    db = SessionLocal()
    try:
        if db.query(Account).filter(Account.email == "owner@petal.house").first():
            return
        space = Space(name="The little corner", invite_code="GARDEN24", theme="#aeb58a",
                      quote="Somewhere between little rituals and ordinary days, we grow together.")
        db.add(space)
        db.flush()
        owner = Account(name="Alex", email="owner@petal.house", password_hash=hash_password("garden123"), role="OWNER", space_id=space.id)
        pet = Account(name="Milo", email="puppy@petal.house", password_hash=hash_password("garden123"), role="PUPPY", points=120, space_id=space.id)
        db.add_all([owner, pet])
        db.flush()
        db.add_all([
            Task(title="Make the bed", detail="A little reset for the room.", points=15, status="OPEN", assignee_id=pet.id, created_by_id=owner.id, space_id=space.id),
            Task(title="Drink a glass of water", detail="Take a tiny moment to look after yourself.", points=10, status="OPEN", assignee_id=pet.id, created_by_id=owner.id, space_id=space.id),
            Task(title="Read for twenty minutes", detail="Any book counts. Enjoy the quiet.", points=25, status="SUBMITTED", assignee_id=pet.id, created_by_id=owner.id, space_id=space.id),
        ])
        db.add_all([
            JournalPost(title="A soft kind of Sunday", body="Slow mornings, an open window and nowhere else we need to be. I want to remember days like this.", author_id=owner.id, space_id=space.id),
            JournalPost(title="Little victories", body="Today I showed up for myself, even when it was a small thing. That counts.", author_id=pet.id, space_id=space.id),
        ])
        db.add_all([
            Habit(title="Drink enough water", detail="A small kindness to your body.", frequency="Daily", streak=3, last_check=date.today(), space_id=space.id),
            Habit(title="Read a few pages", detail="Even five pages is a beginning.", frequency="Daily", streak=1, space_id=space.id),
        ])
        db.add_all([
            Goal(title="Save for a little trip", detail="A weekend somewhere green.", progress=3, target=8, space_id=space.id),
            Goal(title="Finish our reading list", detail="One chapter at a time.", progress=5, target=12, space_id=space.id),
        ])
        db.add_all([
            Reward(title="Pick tonight's movie", detail="You get the final say, naturally.", cost=40, space_id=space.id),
            Reward(title="A cosy breakfast", detail="A slow morning with your favourite food.", cost=80, space_id=space.id),
            Reward(title="Choose our next date", detail="Plan a little adventure together.", cost=120, space_id=space.id),
        ])
        db.add_all([
            AlbumItem(caption="A morning worth remembering", image_url="https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?auto=format&fit=crop&w=900&q=80", author_id=owner.id, space_id=space.id),
            AlbumItem(caption="Somewhere quiet and green", image_url="https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=900&q=80", author_id=pet.id, space_id=space.id),
            AlbumItem(caption="Little things, lovely days", image_url="https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=80", author_id=owner.id, space_id=space.id),
        ])
        db.add(PointEvent(account_id=pet.id, actor_id=owner.id, amount=20, reason="A little encouragement"))
        db.commit()
    finally:
        db.close()


seed_demo_data()
