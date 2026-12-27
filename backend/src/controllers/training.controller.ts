import type { Request, Response } from "express";
import { z } from "zod";
import { COURSES, LANGUAGES, type TrainingRole } from "../config/training";
import { session } from "../middleware/auth";
import * as training from "../services/training.service";

const maxDay = Math.max(...Object.values(COURSES).map((course) => course.days));
const number = z.coerce.number().int().min(1).max(maxDay);
const role = z.enum(Object.keys(COURSES) as [TrainingRole, ...TrainingRole[]]);
const language = z.enum(LANGUAGES);
const text = (max: number) => z.string({ error: "Please fill all required details" }).trim().min(1, "Please fill all required details").max(max);

const position = z.object({ position: z.number().min(0).max(100_000) });
const answers = z.object({ answers: z.record(z.uuid(), z.number().int().min(0).max(5)) });
const video = z.object({
  role,
  day: number,
  language,
  title: text(150),
  link: text(300),
  durationSeconds: z.number().min(10).max(14_400),
  state: z.string().trim().max(60).optional(),
  district: z.string().trim().max(60).optional(),
});
const question = z.object({
  role,
  testNo: number,
  language,
  question: text(500),
  options: z.array(text(200)).min(2).max(6),
  answer: z.number().int().min(0).max(5),
});
const id = z.uuid("Invalid id");
const staff = (req: Request) => session(req).accountId!;

export const mine = async (req: Request, res: Response) => void res.json(await training.getTraining(session(req)));
export const day = async (req: Request, res: Response) =>
  void res.json(await training.getDay(session(req), number.parse(req.params.day)));
export const progress = async (req: Request, res: Response) =>
  void res.json(await training.reportWatching(session(req), number.parse(req.params.day), position.parse(req.body).position));
export const startTest = async (req: Request, res: Response) =>
  void res.status(201).json(await training.startTest(session(req), number.parse(req.params.no)));
export const submitTest = async (req: Request, res: Response) =>
  void res.json(await training.submitTest(session(req), id.parse(req.params.id), answers.parse(req.body).answers));
export const savePhoto = async (req: Request, res: Response) => void res.status(201).json(await training.savePhoto(session(req), req.file));
export const getPhoto = async (req: Request, res: Response) => void res.json(await training.getPhoto(session(req)));

export const team = async (req: Request, res: Response) => void res.json(await training.teamTraining(role.parse(req.query.role)));
export const addVideo = async (req: Request, res: Response) =>
  void res.status(201).json(await training.addVideo(staff(req), video.parse(req.body)));
export const addQuestion = async (req: Request, res: Response) =>
  void res.status(201).json(await training.addQuestion(staff(req), question.parse(req.body)));
export const remove = (kind: "videos" | "questions") => async (req: Request, res: Response) =>
  void res.json(await training.removeItem(staff(req), kind, id.parse(req.params.id)));
