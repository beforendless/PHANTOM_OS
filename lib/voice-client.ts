import type { Socket } from "socket.io-client";

export function buildRtcConfiguration(): RTCConfiguration {
  const iceServers: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];
  const turn = process.env.NEXT_PUBLIC_TURN_URL;
  if (turn) {
    iceServers.push({
      urls: turn,
      username: process.env.NEXT_PUBLIC_TURN_USERNAME ?? "",
      credential: process.env.NEXT_PUBLIC_TURN_CREDENTIAL ?? "",
    });
  }
  return { iceServers };
}

type PeerData = {
  pc: RTCPeerConnection;
  pendingIce: RTCIceCandidateInit[];
};

export class WebRtcVoiceEngine {
  private readonly socket: Socket;
  private readonly selfId: string;
  private readonly config: RTCConfiguration;

  private channelId: string | null = null;
  private localStream: MediaStream | null = null;
  private peers = new Map<string, PeerData>();
  private prePeerIce = new Map<string, RTCIceCandidateInit[]>();
  private onRemoteStream: (userId: string, stream: MediaStream | null) => void;

  constructor(socket: Socket, selfId: string, config: RTCConfiguration) {
    this.socket = socket;
    this.selfId = selfId;
    this.config = config;
    this.onRemoteStream = () => undefined;
  }

  setRemoteStreamHandler(fn: (userId: string, stream: MediaStream | null) => void) {
    this.onRemoteStream = fn;
  }

  getChannelId(): string | null {
    return this.channelId;
  }

  async acquireLocalAudio(): Promise<MediaStream> {
    if (!this.localStream) {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
    }
    return this.localStream;
  }

  attachToVoiceChannel(channelId: string) {
    this.channelId = channelId;
  }

  private createPeer(remoteUserId: string): PeerData {
    const existing = this.peers.get(remoteUserId);
    if (existing) return existing;

    const pc = new RTCPeerConnection(this.config);
    const queued = this.prePeerIce.get(remoteUserId) ?? [];
    this.prePeerIce.delete(remoteUserId);
    const pendingIce: RTCIceCandidateInit[] = [...queued];

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) {
        pc.addTrack(track, this.localStream);
      }
    }

    pc.ontrack = (ev) => {
      const stream = ev.streams[0] ?? new MediaStream([ev.track]);
      this.onRemoteStream(remoteUserId, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState !== "failed") return;
      const rid = remoteUserId;
      this.removePeer(rid);
      if (this.channelId && this.selfId < rid) {
        queueMicrotask(() => void this.negotiateAsCaller(rid));
      }
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || !this.channelId) return;
      this.socket.emit("voice:ice-candidate", {
        channelId: this.channelId,
        targetUserId: remoteUserId,
        candidate: ev.candidate.toJSON(),
      });
    };

    const data: PeerData = { pc, pendingIce };
    this.peers.set(remoteUserId, data);
    return data;
  }

  private async drainIce(remoteUserId: string) {
    const row = this.peers.get(remoteUserId);
    if (!row) return;
    const { pc, pendingIce } = row;
    for (const c of pendingIce.splice(0, pendingIce.length)) {
      try {
        await pc.addIceCandidate(c);
      } catch {
        /* ignore */
      }
    }
  }

  async addIceFromRemote(fromUserId: string, candidate: RTCIceCandidateInit) {
    const row = this.peers.get(fromUserId);
    if (!row) {
      const q = this.prePeerIce.get(fromUserId) ?? [];
      q.push(candidate);
      this.prePeerIce.set(fromUserId, q);
      return;
    }
    const { pc, pendingIce } = row;
    if (!pc.remoteDescription) {
      pendingIce.push(candidate);
      return;
    }
    try {
      await pc.addIceCandidate(candidate);
    } catch {
      pendingIce.push(candidate);
    }
  }

  removePeer(remoteUserId: string) {
    const row = this.peers.get(remoteUserId);
    if (!row) return;
    row.pc.close();
    this.peers.delete(remoteUserId);
    this.onRemoteStream(remoteUserId, null);
  }

  teardownPeers() {
    for (const id of [...this.peers.keys()]) {
      this.removePeer(id);
    }
  }

  stopMicrophone() {
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;
  }

  destroy() {
    this.teardownPeers();
    this.prePeerIce.clear();
    this.stopMicrophone();
    this.channelId = null;
  }

  setLocalMuted(muted: boolean) {
    this.localStream?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }

  async negotiateAsCaller(remoteUserId: string) {
    if (remoteUserId === this.selfId) return;
    if (remoteUserId < this.selfId) return;

    const { pc } = this.createPeer(remoteUserId);
    if (pc.signalingState !== "stable") return;
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    this.socket.emit("voice:offer", {
      channelId: this.channelId,
      targetUserId: remoteUserId,
      sdp: offer.sdp,
      type: offer.type,
    });
  }

  async onOffer(fromUserId: string, sdp: string, type: RTCSdpType) {
    if (fromUserId === this.selfId) return;
    const { pc } = this.createPeer(fromUserId);
    await pc.setRemoteDescription({ type, sdp });
    await this.drainIce(fromUserId);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    this.socket.emit("voice:answer", {
      channelId: this.channelId,
      targetUserId: fromUserId,
      sdp: answer.sdp,
      type: answer.type,
    });
  }

  async onAnswer(fromUserId: string, sdp: string, type: RTCSdpType) {
    const row = this.peers.get(fromUserId);
    if (!row) return;
    const { pc } = row;
    await pc.setRemoteDescription({ type, sdp });
    await this.drainIce(fromUserId);
  }

  syncMeshPeers(remoteUserIds: string[]) {
    const allowed = new Set(remoteUserIds.filter((id) => id !== this.selfId));
    for (const id of [...this.peers.keys()]) {
      if (!allowed.has(id)) this.removePeer(id);
    }
    for (const id of allowed) {
      if (this.selfId < id) {
        void this.negotiateAsCaller(id);
      }
    }
  }
}
