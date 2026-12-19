/**
 * 文件接口：导出 / 下载 / 上传。
 * 下载类接口自行写流式响应并带 @SkipWrap，跳过统一响应包装。
 */
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import {
  Controller, Get, Header, Post, Query, Res, UploadedFile, UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import type { Response } from 'express'
import { ALLOWED_EXT, UPLOAD_DIR, UPLOAD_MAX_SIZE } from '../../common/utils/upload'
import { BizError } from '../../common/filters/all-exception.filter'
import { SkipWrap } from '../../common/decorators/skip-wrap.decorator'
import { contentDisposition, csvBuffer, dateStamp, toCsv } from '../../common/utils/csv'
import { parseCsv } from '../../common/utils/csv-parse'
import { getDevices } from '../../data/device.data'
import { getEnergyReadings } from '../../data/energy.data'
import { getMaintenanceOrders } from '../../data/maintenance.data'
import { getChecks } from '../../data/quality.data'
import { getProduction } from '../../data/production.data'
import { getPlans } from '../../data/plan.data'
import { getTasks } from '../../data/task.data'
import { getWorkOrders, upsertWorkOrders } from '../../data/workorder.data'
import { DeviceQueryDto } from '../device/dto/device.dto'
import { EnergyQueryDto } from '../energy/dto/energy.dto'
import { MaintenanceQueryDto } from '../maintenance/dto/maintenance.dto'
import { QualityQueryDto } from '../quality/dto/quality.dto'
import { PlanQueryDto } from '../plan/dto/plan-query.dto'
import { TaskQueryDto } from '../task/dto/task.dto'
import { QueryWorkOrderDto } from '../workorder/dto/query-workorder.dto'
import type { Attachment, WorkOrder, WorkOrderImportResult } from '../../types/business.types'

@Controller()
export class FileController {
  @Get('export/workorders')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportWorkOrders(@Query() query: QueryWorkOrderDto, @Res() res: Response): Promise<void> {
    const list = await getWorkOrders(query)
    const csv = toCsv(
      ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '已完成', '状态', '优先级', '负责人', '计划完工'],
      list.map((o) => [o.id, o.name, o.product, o.line, o.qty, o.done, o.status, o.priority, o.owner, o.planEnd]),
    )
    this.sendCsv(res, csv, `工单列表_${dateStamp()}.csv`)
  }

  @Get('export/production')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  exportProduction(@Res() res: Response): void {
    const p = getProduction()
    const csv = toCsv(
      ['产线', '当前工单', '运行状态', '节拍(s)', '产量', '进度(%)', 'OEE(%)'],
      p.lines.map((l) => [l.name, l.order, l.state, l.takt, l.output, l.progress.toFixed(1), l.oee.toFixed(1)]),
    )
    this.sendCsv(res, csv, `产线总览_${dateStamp()}.csv`)
  }

  /**
   * 按筛选条件导出计划看板，列名与前端 exportPlans 一致。
   * 查询复用 getPlans，因此 taskId（派发任务编号）也会一并导出。
   */
  @Get('export/plans')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportPlans(@Query() query: PlanQueryDto, @Res() res: Response): Promise<void> {
    const list = await getPlans(query)
    const csv = toCsv(
      ['计划编号', '计划名称', '产品型号', '产线', '计划数量', '已完成', '状态', '优先级', '负责人', '开始日期', '完工日期', '派发任务'],
      list.map((p) => [
        p.id, p.title, p.product, p.line, p.qty, p.done, p.status, p.priority,
        p.owner, p.planStart, p.planEnd, p.taskId || '',
      ]),
    )
    this.sendCsv(res, csv, `计划看板_${dateStamp()}.csv`)
  }

  /** 按筛选条件导出派发任务，列名与前端 exportTasks 一致 */
  @Get('export/tasks')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportTasks(@Query() query: TaskQueryDto, @Res() res: Response): Promise<void> {
    const list = await getTasks(query)
    const csv = toCsv(
      ['任务编号', '任务标题', '关联计划', '产线', '负责人', '优先级', '截止时间', '状态', '进度(%)', '创建日期', '备注'],
      list.map((t) => [
        t.id, t.title, t.planId, t.line, t.assignee, t.priority,
        t.deadline, t.status, t.progress, t.createdAt, t.remark,
      ]),
    )
    this.sendCsv(res, csv, `任务派发_${dateStamp()}.csv`)
  }

  /** 设备台账导出：列顺序与前端 exportDevices 一致 */
  @Get('export/devices')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportDevices(@Query() query: DeviceQueryDto, @Res() res: Response): Promise<void> {
    const list = await getDevices(query)
    const csv = toCsv(
      ['设备主键', '设备名称', '设备编号', '设备类型', '所属车间', '所属产线', '规格型号', '供应商', '安装日期', '状态', '责任人', '运行小时', '健康度(%)', '最近维保'],
      list.map((d) => [
        d.id, d.name, d.code, d.type, d.workshop, d.line, d.model, d.vendor,
        d.installedAt, d.status, d.owner, d.runtimeHours, d.health, d.lastMaintenance,
      ]),
    )
    this.sendCsv(res, csv, `设备台账_${dateStamp()}.csv`)
  }

  /** 维保工单导出：按当前筛选条件输出 */
  @Get('export/maintenance')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportMaintenance(@Query() query: MaintenanceQueryDto, @Res() res: Response): Promise<void> {
    const list = await getMaintenanceOrders(query)
    const csv = toCsv(
      ['工单编号', '维保标题', '设备编号', '设备名称', '类型', '执行人', '优先级', '状态', '计划日期', '完成日期', '说明', '创建日期'],
      list.map((o) => [
        o.id, o.title, o.deviceId, o.deviceName, o.type, o.assignee, o.priority,
        o.status, o.planDate, o.finishDate, o.description, o.createdAt,
      ]),
    )
    this.sendCsv(res, csv, `维保工单_${dateStamp()}.csv`)
  }

  /** 能耗明细导出：分析页当前筛选条件所见即所导 */
  @Get('export/energy')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportEnergy(@Query() query: EnergyQueryDto, @Res() res: Response): Promise<void> {
    const list = await getEnergyReadings(query)
    const csv = toCsv(
      ['日期', '车间', '能源类型', '实际能耗(kWh)', '基准能耗(kWh)', '偏差(%)'],
      list.map((item) => [
        item.date, item.workshop, item.type, item.value.toFixed(1), item.baseline.toFixed(1),
        item.baseline ? ((item.value / item.baseline - 1) * 100).toFixed(1) : '0.0',
      ]),
    )
    this.sendCsv(res, csv, `能耗明细_${dateStamp()}.csv`)
  }

  /** 质检记录导出：按当前筛选条件输出 */
  @Get('export/checks')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportChecks(@Query() query: QualityQueryDto, @Res() res: Response): Promise<void> {
    const list = await getChecks(query)
    const csv = toCsv(
      ['质检编号', '批次号', '产品', '产线', '工单', '工序', '检验员', '判定', '抽检数', '不良数', '不良项', '检验时间'],
      list.map((c) => [
        c.id, c.batch, c.product, c.line, c.workOrder, c.stage, c.inspector,
        c.result, c.samples, c.defects, c.defectType, c.createdAt,
      ]),
    )
    this.sendCsv(res, csv, `质检记录_${dateStamp()}.csv`)
  }

  @Get('download/template')
  @SkipWrap()
  @Header('Content-Type', 'text/csv; charset=utf-8')
  downloadTemplate(@Res() res: Response): void {
    const csv = toCsv(
      ['工单编号', '工单名称', '产品型号', '所属产线', '计划数量', '负责人', '计划完工日期'],
      [['WO-2026-0001', '示例工单', '智能控制盒 A2', '一号产线', 1000, '宋腾', '2026-12-31']],
    )
    this.sendCsv(res, csv, '工单导入模板.csv')
  }

  /**
   * 导入工单：列顺序与 /download/template 一致，
   * 工单编号, 工单名称, 产品型号, 所属产线, 计划数量, 负责人, 计划完工日期。
   * 失败行收集到 errors，成功行 upsert 落库。
   */
  @Post('upload/workorders')
  @UseInterceptors(FileInterceptor('file'))
  async importWorkOrders(@UploadedFile() file: Express.Multer.File): Promise<WorkOrderImportResult> {
    if (!file) throw new BizError('未获取到上传文件')
    if (file.size === 0) throw new BizError('文件内容为空，请检查后重试')
    if (!/\.(csv|txt)$/i.test(file.originalname)) throw new BizError('仅支持 .csv / .txt 文件')

    const dataRows = parseCsv(file.buffer.toString('utf8')).slice(1)
    const valid: WorkOrder[] = []
    const errors: Array<{ row: number; message: string }> = []

    dataRows.forEach((cells, idx) => {
      const rowNo = idx + 2 // Excel 行号，表头为第 1 行
      if (cells.length < 7) {
        errors.push({ row: rowNo, message: '列数不足，模板要求 7 列' })
        return
      }
      const [id, name, product, line, qtyText, owner, planEnd] = cells.map((cell) => cell.trim())
      const qty = Number(qtyText)
      if (!id) { errors.push({ row: rowNo, message: '工单编号为空' }); return }
      if (!name) { errors.push({ row: rowNo, message: '工单名称为空' }); return }
      if (!Number.isFinite(qty) || qty < 0) { errors.push({ row: rowNo, message: '计划数量非法' }); return }

      valid.push({
        id, name, product, line, qty,
        done: 0, status: '待排产', priority: '中', owner, planEnd, attachments: [],
      })
    })

    // 合法行批量落库；重复工单号按 upsert 覆盖
    const success = await upsertWorkOrders(valid)
    return { total: dataRows.length, success, fail: errors.length, errors }
  }

  /**
   * 通用文件上传：图片/文档落盘到 uploads/，返回附件元信息供前端回传给业务表单。
   * 用内存收集后用白名单扩展名重写文件名，避免目录穿越与覆盖；按 YYYY/MM 分目录。
   */
  @Post('upload/file')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: UPLOAD_MAX_SIZE } }))
  async uploadFile(@UploadedFile() file: Express.Multer.File): Promise<Attachment> {
    if (!file) throw new BizError('未获取到上传文件')
    if (file.size === 0) throw new BizError('文件内容为空，请检查后重试')

    const ext = extname(file.originalname).toLowerCase()
    const mime = ALLOWED_EXT[ext]
    if (!mime) throw new BizError('不支持的文件类型，允许图片、PDF、Office、CSV、TXT、ZIP')

    const now = new Date()
    const month = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`
    const dir = join(UPLOAD_DIR, month)
    await mkdir(dir, { recursive: true })

    const storedName = `${randomUUID()}${ext}`
    await writeFile(join(dir, storedName), file.buffer)

    return {
      uid: randomUUID(),
      name: file.originalname,
      url: `/uploads/${month}/${storedName}`,
      size: file.size,
      mime,
    }
  }

  private sendCsv(res: Response, csv: string, filename: string): void {
    res.setHeader('Content-Disposition', contentDisposition(filename))
    res.send(csvBuffer(csv))
  }
}
